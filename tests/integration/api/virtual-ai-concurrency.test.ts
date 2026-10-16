import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import { unknownAttributes, type VirtualSession } from "@/src/domain/virtual/model";
import { writeFileSync } from "node:fs";
import path from "node:path";

const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST as recognize } from "@/app/api/virtual/sessions/[sessionId]/recognition/route";
let fixture: ReturnType<typeof createVirtualFixture>;
let connection: DatabaseHandle;
let other: VirtualSessionService;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
  const s = fixture.session;
  s.state = "WORKBENCH";
  s.materials = [
    {
      id: randomUUID(),
      name: "测试茶",
      category: "tea",
      source: "manual",
      catalogId: null,
      liquid: true,
      alcohol: false,
      abv: 0,
      confirmed: true,
      attributes: unknownAttributes(),
    },
  ];
  s.confirmed = structuredClone(s.materials);
  s.candidates = structuredClone(s.materials);
  s.draft.portions = [{ materialId: s.materials[0].id, amountMl: 100 }];
  save(s);
  fixture.runtime.providerFor().estimateAttributes = async (materials) => ({
    items: materials.map((m) => ({
      materialId: m.id,
      color: "#123456",
      opacity: 0.4,
      flavors: ["茶"],
      basis: "known_category" as const,
    })),
  });
  fixture.runtime.providerFor().propose = async (session) => ({
    portions: session.draft.portions,
    reason: "正常建议",
    unusedReasons: {},
    unmetGoals: [],
  });
  connection = createDatabase(fixture.env.DATABASE_PATH);
  other = new VirtualSessionService(
    new DrizzleVirtualRepository(connection.db),
    fixture.runtime.providerFor(),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  connection.close();
  fixture.close();
});
function save(s: VirtualSession) {
  fixture.db.sqlite
    .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(s), s.id);
}
function call(
  service: VirtualSessionService,
  action = "estimate-attributes",
  s = fixture.session,
  key = randomUUID(),
) {
  return service.execute(s.id, action, {
    requestId: key,
    expectedVersion: s.version,
    ...(action === "mix-proposals" ? { draftVersion: s.draft.version } : {}),
  });
}
function gate() {
  let release!: () => void;
  let entered!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  return { release, entered, wait, started };
}
function holdAttributes(g: ReturnType<typeof gate>, fail = false) {
  const normal = fixture.runtime.providerFor().estimateAttributes;
  fixture.runtime.providerFor().estimateAttributes = async (materials) => {
    g.entered();
    await g.wait;
    if (fail) throw new Error("expired external failure");
    return normal(materials);
  };
}
function outcome(promise: Promise<VirtualSession>) {
  return promise.then(
    (value) => ({ value, error: undefined }),
    (error: unknown) => ({ value: undefined, error }),
  );
}
it.each(["estimate-attributes", "mix-proposals"])(
  "blocks another %s call from a different connection while this session has AI work",
  async (action) => {
    const g = gate();
    holdAttributes(g);
    const first = outcome(call(fixture.runtime.service));
    await g.started;
    // The competitor would finish immediately if it got past the database guard.
    const secondProvider = {
      ...fixture.runtime.providerFor(),
      estimateAttributes: async () => ({ items: [] }),
    };
    const secondService = new VirtualSessionService(
      new DrizzleVirtualRepository(connection.db),
      secondProvider,
    );
    try {
      await expect(call(secondService, action)).rejects.toMatchObject({
        code: "REQUEST_IN_PROGRESS",
        status: 409,
      });
    } finally {
      g.release();
      await first;
    }
    expect((await first).error).toBeUndefined();
    expect(fixture.repository.get(fixture.session.id).materials[0].attributes.flavors).toEqual([
      "茶",
    ]);
  },
);
it("releases on success and failure and allows a later request", async () => {
  const normal = fixture.runtime.providerFor().estimateAttributes;
  fixture.runtime.providerFor().estimateAttributes = async () => {
    throw new Error("external failure");
  };
  await expect(call(fixture.runtime.service)).rejects.toThrow("external failure");
  fixture.runtime.providerFor().estimateAttributes = normal;
  const filled = await call(other);
  const proposal = await call(fixture.runtime.service, "mix-proposals", filled);
  expect(proposal.proposal?.reason).toBe("正常建议");
  expect(fixture.db.sqlite.prepare("SELECT * FROM virtual_ai_leases").all()).toEqual([]);
});
it("does not block an unrelated mixing session", async () => {
  const g = gate();
  holdAttributes(g);
  const first = outcome(call(fixture.runtime.service));
  await g.started;
  const second = fixture.repository.create(randomUUID(), undefined, fixture.session.experienceId);
  Object.assign(second, {
    state: "WORKBENCH",
    materials: structuredClone(fixture.session.materials),
    confirmed: structuredClone(fixture.session.confirmed),
    draft: structuredClone(fixture.session.draft),
  });
  save(second);
  try {
    expect((await call(other, "mix-proposals", second)).proposal?.reason).toBe("正常建议");
  } finally {
    g.release();
    await first;
  }
  expect((await first).error).toBeUndefined();
});
it.each([false, true])(
  "recovers an expired lease and fences old completion (old failure: %s)",
  async (fail) => {
    const firstGate = gate();
    holdAttributes(firstGate, fail);
    const old = outcome(call(fixture.runtime.service));
    await firstGate.started;
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 90001);
    const nextGate = gate();
    const secondProvider = {
      ...fixture.runtime.providerFor(),
      estimateAttributes: async () => ({ items: [] }),
      propose: async (s: VirtualSession) => {
        nextGate.entered();
        await nextGate.wait;
        return { portions: s.draft.portions, reason: "新请求", unusedReasons: {}, unmetGoals: [] };
      },
    };
    const replacement = new VirtualSessionService(
      new DrizzleVirtualRepository(connection.db),
      secondProvider,
    );
    const next = outcome(call(replacement, "mix-proposals"));
    await nextGate.started;
    firstGate.release();
    await old;
    const third = new VirtualSessionService(new DrizzleVirtualRepository(connection.db), {
      ...secondProvider,
      propose: async (s) => ({
        portions: s.draft.portions,
        reason: "不应通过",
        unusedReasons: {},
        unmetGoals: [],
      }),
    });
    try {
      await expect(call(third, "mix-proposals")).rejects.toMatchObject({
        code: "REQUEST_IN_PROGRESS",
      });
    } finally {
      nextGate.release();
      await next;
    }
    expect((await next).error).toBeUndefined();
    expect(fixture.repository.get(fixture.session.id).proposal?.reason).toBe("新请求");
    expect((await old).error).toBeTruthy();
    expect(fixture.db.sqlite.prepare("SELECT * FROM virtual_ai_leases").all()).toEqual([]);
  },
);
it("uses the same AI guard for photo recognition and command requests", async () => {
  const imageId = randomUUID();
  fixture.session.state = "SCAN";
  fixture.session.imageId = imageId;
  save(fixture.session);
  fixture.db.sqlite
    .prepare("INSERT INTO virtual_images(id,session_id,object_key) VALUES(?,?,?)")
    .run(imageId, fixture.session.id, "photo.jpg");
  writeFileSync(path.join(fixture.directory, "photo.jpg"), "fixture image already normalized");
  const g = gate();
  fixture.runtime.providerFor().recognize = async () => {
    g.entered();
    await g.wait;
    return [];
  };
  const context = { params: Promise.resolve({ sessionId: fixture.session.id }) };
  const first = recognize(
    jsonRequest({ requestId: randomUUID(), expectedVersion: 0, imageId }),
    context,
  );
  await g.started;
  try {
    // State checks must not bypass the active lease for another AI request.
    await expect(call(other, "mix-proposals")).rejects.toMatchObject({
      code: "REQUEST_IN_PROGRESS",
    });
  } finally {
    g.release();
    await first;
  }
  expect((await first).status).toBe(200);
});
