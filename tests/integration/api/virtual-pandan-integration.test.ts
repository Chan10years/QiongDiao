import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";
import { createDatabase } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import type { VirtualSession } from "@/src/domain/virtual/model";

const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST as command } from "@/app/api/virtual/sessions/[sessionId]/[action]/route";
import { POST as farm } from "@/app/api/virtual/experiences/route";
import { GET as refresh } from "@/app/api/virtual/sessions/[sessionId]/route";

let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
});
afterEach(() => fixture.close());
const action = (s: VirtualSession, name: string, payload: object = {}) =>
  command(jsonRequest({ requestId: randomUUID(), expectedVersion: s.version, ...payload }), {
    params: Promise.resolve({ sessionId: s.id, action: name }),
  });
async function execute(s: VirtualSession, name: string, payload: object = {}) {
  const response = await action(s, name, payload);
  expect(response.status).toBe(200);
  return (await response.json()).data as VirtualSession;
}

it("HTTP awards only each earned pandan ingredient and cannot load the recipe early or in another experience", async () => {
  const session = fixture.session;
  for (const step of [0, 1, 2, 3, 4, 5]) {
    const skipped = await farm(
      jsonRequest({ id: session.experienceId, originId: "pandan", step: step + 1 }),
    );
    expect(skipped.status).toBe(409);
    const locked = await action(session, "load-recipe", { recipeId: "pandan-coconut" });
    expect(locked.status).toBe(403);
    expect((await locked.json()).error.code).toBe("RECIPE_LOCKED");
    expect(fixture.repository.get(session.id)?.version).toBe(0);
    const advanced = await farm(
      jsonRequest({ id: session.experienceId, originId: "pandan", step }),
    );
    expect(advanced.status).toBe(200);
    const data = (await advanced.json()).data;
    expect(data.progress.pandan).toBe(step + 1);
    expect(data.liquidIds).toEqual(
      step < 2
        ? []
        : step < 5
          ? ["hainan-pandan-liquid"]
          : ["hainan-pandan-liquid", "hainan-coconut-milk"],
    );
    expect(data.recipeIds).toEqual(step < 5 ? [] : ["pandan-coconut"]);
    const replay = await farm(jsonRequest({ id: session.experienceId, originId: "pandan", step }));
    expect(replay.status).toBe(200);
    expect((await replay.json()).data).toEqual(data);
    const read = await farm(jsonRequest({ id: session.experienceId }));
    expect((await read.json()).data).toEqual(data);
    if (step === 2) {
      const picker = fixture.repository.create(randomUUID(), undefined, session.experienceId);
      const selected = await execute(picker, "material-selection", {
        recommendationSetId: picker.recommendationSetId,
        selectedCatalogIds: ["hainan-pandan-liquid"],
      });
      expect(selected.materials.map((m) => m.id)).toEqual(["hainan-pandan-liquid"]);
    }
  }
  expect(
    (await farm(jsonRequest({ id: session.experienceId, originId: "pandan", step: 6 }))).status,
  ).toBe(409);
  const other = fixture.runtime.experiences.create();
  const isolated = fixture.repository.create(randomUUID(), undefined, other.id);
  expect((await action(isolated, "load-recipe", { recipeId: "pandan-coconut" })).status).toBe(403);
  const loaded = await execute(session, "load-recipe", { recipeId: "pandan-coconut" });
  expect(loaded.draft).toMatchObject({
    cupId: "straight_300",
    portions: [
      { materialId: "hainan-pandan-liquid", amountMl: 120 },
      { materialId: "hainan-coconut-milk", amountMl: 120 },
    ],
  });
});

it("HTTP preserves edited pandan quantities and recipe reference through result generation and fresh connections", async () => {
  for (const step of [0, 1, 2, 3, 4, 5]) {
    expect(
      (await farm(jsonRequest({ id: fixture.session.experienceId, originId: "pandan", step })))
        .status,
    ).toBe(200);
  }
  let s = await execute(fixture.session, "load-recipe", { recipeId: "pandan-coconut" });
  s = await execute(s, "mix-draft", {
    cupId: "straight_300",
    preferences: null,
    portions: [
      { materialId: "hainan-pandan-liquid", amountMl: 100 },
      { materialId: "hainan-coconut-milk", amountMl: 120 },
    ],
  });
  s = await execute(s, "simulations", { draftVersion: s.draft.version });
  expect(s.result).toMatchObject({
    totalMl: 220,
    cup: { capacityMl: 300 },
    source: "manual",
    portions: [
      { materialId: "hainan-pandan-liquid", amountMl: 100 },
      { materialId: "hainan-coconut-milk", amountMl: 120 },
    ],
    referenceRecipe: {
      name: "斑斓椰奶",
      sourceUrl: "https://www.greedygirlgourmet.com/pandan-milk/",
    },
  });
  expect(s.result?.materials.map((m) => m.id)).toEqual([
    "hainan-pandan-liquid",
    "hainan-coconut-milk",
  ]);
  const raw = fixture.db.sqlite
    .prepare("SELECT snapshot_json FROM virtual_sessions WHERE id=?")
    .get(s.id);
  const read = await refresh(new Request("http://localhost/api"), {
    params: Promise.resolve({ sessionId: s.id }),
  });
  expect(read.status).toBe(200);
  expect((await read.json()).data.result).toEqual(s.result);
  const reopened = createDatabase(fixture.env.DATABASE_PATH);
  try {
    expect(new DrizzleVirtualRepository(reopened.db).get(s.id)?.result).toEqual(s.result);
  } finally {
    reopened.close();
  }
  expect(
    fixture.db.sqlite.prepare("SELECT snapshot_json FROM virtual_sessions WHERE id=?").get(s.id),
  ).toEqual(raw);
});

const history = [
  {
    name: "placeholder without flow version",
    version: undefined,
    progress: 6,
    completed: true,
    liquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    recipeIds: ["pandan-coconut"],
    wantProgress: 0,
    wantCompleted: false,
    wantLiquids: [],
    wantRecipes: [],
  },
  {
    name: "v1 partially completed",
    version: 1,
    progress: 4,
    completed: false,
    liquidIds: ["hainan-pandan-liquid"],
    recipeIds: [],
    wantProgress: 4,
    wantCompleted: false,
    wantLiquids: ["hainan-pandan-liquid"],
    wantRecipes: [],
  },
  {
    name: "v1 ingredients ready",
    version: 1,
    progress: 6,
    completed: false,
    liquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    recipeIds: [],
    wantProgress: 6,
    wantCompleted: true,
    wantLiquids: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    wantRecipes: ["pandan-coconut"],
  },
  {
    name: "v1 seven-scene completion",
    version: 1,
    progress: 7,
    completed: true,
    liquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    recipeIds: ["pandan-coconut"],
    wantProgress: 6,
    wantCompleted: true,
    wantLiquids: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    wantRecipes: ["pandan-coconut"],
  },
  {
    name: "v2 partial completion",
    version: 2,
    progress: 3,
    completed: false,
    liquidIds: ["hainan-pandan-liquid"],
    recipeIds: [],
    wantProgress: 3,
    wantCompleted: false,
    wantLiquids: ["hainan-pandan-liquid"],
    wantRecipes: [],
  },
  {
    name: "v2 completion",
    version: 2,
    progress: 6,
    completed: true,
    liquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    recipeIds: ["pandan-coconut"],
    wantProgress: 6,
    wantCompleted: true,
    wantLiquids: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    wantRecipes: ["pandan-coconut"],
  },
];
it.each(history)(
  "reads $name without rewriting original bytes or losing unrelated unlocks",
  async (row) => {
    const id = fixture.session.experienceId;
    if (!id) throw new Error("Pandan fixture requires an experience id");
    const old = {
      id,
      progress: { coffee: 3, pandan: row.progress },
      completed: ["coffee", ...(row.completed ? ["pandan"] : [])],
      liquidIds: ["hainan-coffee", ...row.liquidIds],
      recipeIds: row.recipeIds,
      flowVersions: {
        coffee: 2,
        tea: 2,
        lychee: 2,
        ...(row.version === undefined ? {} : { pandan: row.version }),
      },
    };
    const raw = JSON.stringify(old);
    fixture.db.sqlite
      .prepare("UPDATE experience_sessions SET snapshot_json=? WHERE id=?")
      .run(raw, id);
    const response = await farm(jsonRequest({ id }));
    expect(response.status).toBe(200);
    const data = (await response.json()).data;
    expect(data.progress).toEqual({ coffee: 3, pandan: row.wantProgress });
    expect(data.completed).toEqual(["coffee", ...(row.wantCompleted ? ["pandan"] : [])]);
    expect(data.liquidIds).toEqual(["hainan-coffee", ...row.wantLiquids]);
    expect(data.recipeIds).toEqual(row.wantRecipes);
    expect(data.flowVersions.pandan).toBe(2);
    const reopened = createDatabase(fixture.env.DATABASE_PATH);
    try {
      expect(new ExperienceStore(reopened.db).get(id)).toEqual(data);
    } finally {
      reopened.close();
    }
    expect(
      fixture.db.sqlite.prepare("SELECT snapshot_json FROM experience_sessions WHERE id=?").get(id),
    ).toEqual({ snapshot_json: raw });
    if (row.wantCompleted) {
      const replay = await farm(jsonRequest({ id, originId: "pandan", step: 0 }));
      expect((await replay.json()).data).toEqual(data);
    }
  },
);
