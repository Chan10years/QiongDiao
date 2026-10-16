import { afterEach, describe, expect, it } from "vitest";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { normalizeSession } from "@/src/domain/virtual/compatibility";
import { randomUUID } from "node:crypto";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import { estimateMix, shrinkToCapacity } from "@/src/domain/virtual/estimate";
import { unknownAttributes, type Drink, type VirtualSession } from "@/src/domain/virtual/model";
import type { VirtualProvider } from "@/src/providers/virtual-provider";
import type { LegacyVirtualSessionSnapshot } from "@/src/domain/virtual/legacy-snapshot";

function drink(id: string, abv = 0): Drink {
  return {
    id,
    name: id,
    category: abv ? "spirit" : "mixer",
    source: "manual",
    catalogId: null,
    confirmed: true,
    liquid: true,
    alcohol: abv > 0,
    abv,
    attributes: unknownAttributes(),
  };
}
const portions = (a: number, b: number) => [
  { materialId: "a", amountMl: a },
  { materialId: "b", amountMl: b },
];
describe("deterministic virtual estimates", () => {
  it("does not infer allergen warnings or request allergen data", () => {
    const milk = { ...drink("milk"), name: "牛奶" };
    for (const allergens of [null, ["milk"]]) {
      milk.attributes.allergens = allergens;
      const estimate = estimateMix([milk], {
        cupId: "straight_300",
        preferences: null,
        portions: [{ materialId: milk.id, amountMl: 100 }],
      });
      expect(estimate.safety.hits.some((hit) => hit.ruleId === "SAFETY_ALLERGEN")).toBe(false);
      expect(estimate.missingAttributes.some((item) => item.includes("过敏原"))).toBe(false);
      expect(estimate.missingAttributes).toContain("牛奶：颜色未知");
    }
  });
  it("rejects solids and gram portions", () => {
    const draft = {
      cupId: "straight_300" as const,
      preferences: null,
      portions: [{ materialId: "a", amountMl: 100 }],
    };
    expect(() => estimateMix([{ ...drink("a"), liquid: false }], draft)).toThrow(/仅支持/);
    expect(() =>
      estimateMix([drink("a")], {
        ...draft,
        portions: [{ materialId: "a", amountMl: 0, amountGrams: 20 }],
      }),
    ).toThrow(/仅支持/);
  });
  it("preserves unknown values and ignores zero-volume ingredients", () => {
    const a = drink("a");
    a.attributes = {
      ...a.attributes,
      color: "#ff0000",
      opacity: 0.7,
      flavors: ["甜"],
      allergens: [],
    };
    const zero = drink("b");
    zero.abv = null;
    zero.alcohol = null;
    const result = estimateMix([a, zero], {
      cupId: "straight_300",
      portions: portions(100, 0),
      preferences: null,
    });
    expect(result.estimatedColor).toBe("#ff0000");
    expect(result.estimatedAbv).toBe(0);
    expect(result.missingAttributes).toEqual([]);
    expect(
      estimateMix([a, drink("b")], {
        cupId: "straight_300",
        portions: portions(100, 100),
        preferences: null,
      }).estimatedColor,
    ).toBeNull();
  });
  it("mixes in linear RGB and computes ABV by volume", () => {
    const a = drink("a", 40);
    const b = drink("b");
    a.attributes.color = "#000000";
    b.attributes.color = "#ffffff";
    expect(
      estimateMix([a, b], { cupId: "straight_300", portions: portions(50, 150), preferences: null })
        .estimatedAbv,
    ).toBe(10);
    expect(
      estimateMix([a, b], {
        cupId: "straight_300",
        portions: portions(100, 100),
        preferences: null,
      }).estimatedColor,
    ).toBe("#bcbcbc");
  });
  it("allows overfull drafts but blocks execution and empty results", () => {
    const draft = { cupId: "short_200" as const, portions: portions(200, 100), preferences: null };
    expect(estimateMix([drink("a"), drink("b")], draft, false).totalMl).toBe(300);
    expect(() => estimateMix([drink("a"), drink("b")], draft)).toThrow(/杯容量/);
    expect(() =>
      estimateMix([drink("a"), drink("b")], { ...draft, portions: portions(0, 0) }),
    ).toThrow(/用量/);
  });
  it("uses stable IDs to distribute integer remainders exactly", () => {
    expect(shrinkToCapacity(portions(200, 100), 200)).toEqual(portions(133, 67));
    expect(
      shrinkToCapacity(
        [
          { materialId: "b", amountMl: 1 },
          { materialId: "a", amountMl: 1 },
          { materialId: "c", amountMl: 1 },
        ],
        2,
      ),
    ).toEqual([
      { materialId: "b", amountMl: 1 },
      { materialId: "a", amountMl: 1 },
      { materialId: "c", amountMl: 0 },
    ]);
  });
  it("rejects duplicate, foreign, fractional and unconfirmed inputs", () => {
    for (const bad of [
      portions(1.5, 0),
      portions(-1, 10),
      [
        { materialId: "a", amountMl: 50 },
        { materialId: "a", amountMl: 50 },
      ],
    ])
      expect(() =>
        estimateMix([drink("a"), drink("b")], {
          cupId: "straight_300",
          portions: bad,
          preferences: null,
        }),
      ).toThrow();
    const a = drink("a");
    a.abv = null;
    expect(() =>
      estimateMix([a, drink("b")], {
        cupId: "straight_300",
        portions: portions(50, 50),
        preferences: null,
      }),
    ).toThrow(/酒精/);
  });
});

let handles: DatabaseHandle[] = [];
afterEach(() => {
  handles.forEach((db) => db.close());
  handles = [];
});
function setup(provider?: VirtualProvider) {
  const db = createDatabase(":memory:");
  db.applyMigrations();
  handles.push(db);
  const repo = new DrizzleVirtualRepository(db.db);
  const ai: VirtualProvider = provider ?? {
    recognize: async () => [],
    estimateAttributes: async () => ({ items: [] }),
    propose: async (s) => ({
      portions: s.draft.portions.map((p, i) => ({ ...p, amountMl: i === 0 ? 80 : 120 })),
      reason: "测试提案",
      unusedReasons: {},
      unmetGoals: [],
    }),
  };
  const service = new VirtualSessionService(repo, ai);
  const experiences = new ExperienceStore(db.db);
  const experience = experiences.create();
  const session = repo.create(randomUUID(), undefined, experience.id);
  const call = (s: VirtualSession, action: string, body = {}) =>
    service.execute(s.id, action, { requestId: randomUUID(), expectedVersion: s.version, ...body });
  return { db, repo, service, session, call, experiences, experience };
}
it("persists farm origin and rejects reuse of a creation key for a different farm", () => {
  const c = setup();
  const key = randomUUID();
  const session = c.repo.create(key, "coffee");
  expect(c.repo.get(session.id).presetId).toBe("coffee");
  expect(c.repo.create(key, "coffee").id).toBe(session.id);
  expect(() => c.repo.create(key, "tea")).toThrow(/请求标识/);
});
it("rejects manually submitted solids", async () => {
  const c = setup();
  const s = await c.call(c.session, "manual");
  await expect(
    c.call(s, "add-drink", { name: "红豆", liquid: false, alcohol: false, abv: 0 }),
  ).rejects.toThrow();
});
async function workbench(context: ReturnType<typeof setup>) {
  let s = await context.call(context.session, "manual");
  for (const name of ["饮品甲", "饮品乙"])
    s = await context.call(s, "add-drink", { name, liquid: true, alcohol: false, abv: 0 });
  s = await context.call(s, "ingredients", {
    snapshotId: s.snapshotId,
    retainedItemIds: s.candidates.map((d) => d.id),
    edits: [],
    answers: [],
  });
  expect(s.recommendations).toEqual([]);
  return context.call(s, "material-selection", {
    recommendationSetId: s.recommendationSetId,
    selectedCatalogIds: [],
  });
}
async function result(context: ReturnType<typeof setup>) {
  let s = await workbench(context);
  expect(s.draft.portions.every((p) => p.amountMl === 0)).toBe(true);
  s = await context.call(s, "mix-draft", {
    cupId: "straight_300",
    portions: s.draft.portions.map((p) => ({ ...p, amountMl: 100 })),
    preferences: null,
  });
  return context.call(s, "simulations", { draftVersion: s.draft.version });
}
describe("virtual session transactions and iteration", () => {
  it("stores AI-estimated appearance and flavors while keeping confirmation copies aligned", async () => {
    const c = setup({
      recognize: async () => [],
      estimateAttributes: async (materials) => ({
        items: materials.map((item, index) => ({
          materialId: item.id,
          color: index === 0 ? "#5A2414" : "#C48B45",
          opacity: 0.8,
          flavors: ["甜"],
          basis: "known_category" as const,
        })),
      }),
      propose: async () => ({ portions: [], reason: "unused", unusedReasons: {}, unmetGoals: [] }),
    });
    let s = await workbench(c);
    s = await c.call(s, "estimate-attributes");
    expect(s.materials.map((item) => item.attributes.color)).toEqual(["#5a2414", "#c48b45"]);
    expect(s.confirmed.map((item) => item.attributes.color)).toEqual(["#5a2414", "#c48b45"]);
    expect(s.candidates.map((item) => item.attributes.color)).toEqual(["#5a2414", "#c48b45"]);
    expect(s.materials.map((item) => item.attributes.opacity)).toEqual([0.8, 0.8]);
    expect(s.confirmed.map((item) => item.attributes.flavors)).toEqual([["甜"], ["甜"]]);
    expect(s.materials.map((item) => item.attributes.allergens)).toEqual([null, null]);
    expect(
      s.materials.every((item) => item.attributes.provenance === "ai-attributes:known_category"),
    ).toBe(true);
    expect(
      estimateMix(s.materials, {
        cupId: "straight_300",
        portions: s.materials.map((item) => ({ materialId: item.id, amountMl: 100 })),
        preferences: null,
      }).estimatedColor,
    ).toMatch(/^#[0-9a-f]{6}$/);
  });
  it("creates once and rejects reuse of the same key for another action", async () => {
    const c = setup();
    const id = randomUUID();
    const a = c.repo.create(id);
    expect(c.repo.create(id)).toEqual(a);
    await expect(
      c.service.execute(a.id, "manual", { requestId: id, expectedVersion: 0 }),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_KEY_REUSED" });
  });
  it("cannot skip confirmation or inject catalog IDs", async () => {
    const c = setup();
    await expect(c.call(c.session, "simulations", { draftVersion: 0 })).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
    let s = await workbench(c);
    s = await c.call(s, "navigate", { target: "LOCAL_SELECTION" });
    await expect(
      c.call(s, "material-selection", {
        recommendationSetId: s.recommendationSetId,
        selectedCatalogIds: ["invented"],
      }),
    ).rejects.toMatchObject({ code: "INVALID_REQUEST" });
  });
  it("replays a result exactly and invalidates only its current reference on editing", async () => {
    const c = setup();
    let s = await result(c);
    const original = s.result!;
    s = await c.call(s, "navigate", { target: "WORKBENCH" });
    const request = {
      requestId: randomUUID(),
      expectedVersion: s.version,
      draftVersion: s.draft.version,
    };
    const first = await c.service.execute(s.id, "simulations", request);
    const second = await c.service.execute(s.id, "simulations", request);
    expect(second).toEqual(first);
    s = await c.call(first, "navigate", { target: "WORKBENCH" });
    s = await c.call(s, "mix-draft", {
      cupId: "short_200",
      portions: s.draft.portions,
      preferences: null,
    });
    expect(s.result).toBeNull();
    expect(
      c.db.sqlite.prepare("SELECT snapshot_json FROM virtual_results WHERE id=?").get(original.id),
    ).toBeTruthy();
  });
  it("preserves duplicate names as distinct materials", async () => {
    const c = setup();
    let s = await c.call(c.session, "manual");
    for (let i = 0; i < 2; i++)
      s = await c.call(s, "add-drink", { name: "同名饮品", liquid: true, alcohol: false, abv: 0 });
    expect(new Set(s.candidates.map((d) => d.id)).size).toBe(2);
  });
  it("rejects stale AI after a concurrent draft write", async () => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const c = setup({
      recognize: async () => [],
      estimateAttributes: async () => ({ items: [] }),
      propose: async (s) => {
        await pending;
        return {
          portions: s.draft.portions.map((p) => ({ ...p, amountMl: 100 })),
          reason: "test",
          unusedReasons: {},
          unmetGoals: [],
        };
      },
    });
    let s = await workbench(c);
    const ai = c.call(s, "mix-proposals", { draftVersion: s.draft.version });
    s = await c.call(s, "mix-draft", {
      cupId: "straight_300",
      portions: s.draft.portions.map((p) => ({ ...p, amountMl: 20 })),
      preferences: null,
    });
    release();
    await expect(ai).rejects.toMatchObject({ code: "VERSION_CONFLICT" });
    expect(c.repo.get(s.id).draft.portions[0].amountMl).toBe(20);
  });
  it("retires taste adjustment commands", async () => {
    const c = setup();
    const s = await result(c);
    for (const action of ["taste-feedback", "taste-proposals", "accept-taste"])
      await expect(c.call(s, action)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("normalizes legacy taste state without rewriting the original", async () => {
    const c = setup();
    const s: LegacyVirtualSessionSnapshot = { ...(await result(c)), state: "TASTE_FEEDBACK" };
    delete s.experienceId;
    expect(normalizeSession(s).state).toBe("RESULT");
    expect(s.state).toBe("TASTE_FEEDBACK");
    s.materials[0].liquid = false;
    expect(normalizeSession(s).recoveryRequired).toBe(true);
  });
  it.each(["TASTE_FEEDBACK", "TASTE_PROPOSAL"] as const)(
    "reads stored %s snapshots without rewriting history",
    async (state) => {
      const c = setup();
      const stored = { ...(await result(c)), state };
      const original = JSON.stringify(stored);
      c.db.sqlite
        .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
        .run(original, stored.id);
      expect(c.repo.get(stored.id).state).toBe("RESULT");
      expect(
        c.db.sqlite
          .prepare("SELECT snapshot_json AS raw FROM virtual_sessions WHERE id=?")
          .get(stored.id),
      ).toEqual({ raw: original });
      stored.draft.portions[0].amountGrams = 5;
      const grams = JSON.stringify(stored);
      c.db.sqlite
        .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
        .run(grams, stored.id);
      expect(c.repo.get(stored.id).recoveryRequired).toBe(true);
      expect(
        c.db.sqlite
          .prepare("SELECT snapshot_json AS raw FROM virtual_sessions WHERE id=?")
          .get(stored.id),
      ).toEqual({ raw: grams });
    },
  );
  it("removes obsolete allergen notices from historical results only on read", async () => {
    const s = await result(setup());
    s.result!.missingAttributes = ["牛奶：过敏原资料未知", "牛奶：颜色未知"];
    s.result!.safety.hits = [
      { ruleId: "SAFETY_ALLERGEN", ruleVersion: 1, level: "WARN", reason: "obsolete" },
    ];
    s.result!.safety.level = "WARN";
    const normalized = normalizeSession(s);
    expect(normalized.result!.missingAttributes).toEqual(["牛奶：颜色未知"]);
    expect(normalized.result!.safety.hits).toEqual([]);
    expect(normalized.result!.safety.level).toBe("ALLOW");
    expect(s.result!.safety.level).toBe("WARN");
  });
});

it("unlocks only the final step, survives reads, and is isolated and idempotent", () => {
  const c = setup();
  expect(c.experience.liquidIds).toEqual([]);
  expect(() => c.experiences.advance(c.experience.id, "coffee", 2)).toThrow();
  for (let i = 0; i < 2; i++) {
    c.experiences.advance(c.experience.id, "coffee", i);
    expect(c.experiences.get(c.experience.id).liquidIds).toEqual([]);
  }
  c.experiences.advance(c.experience.id, "coffee", 2);
  c.experiences.advance(c.experience.id, "coffee", 2);
  c.experiences.advance(c.experience.id, "coffee", 0);
  expect(c.experiences.get(c.experience.id).liquidIds).toEqual(["hainan-coffee"]);
  expect(c.experiences.create().liquidIds).toEqual([]);
  expect(c.experiences.advance(c.experience.id, "pandan", 0).progress.pandan).toBe(1);
});
it("allows only unlocked liquids without photo and blocks locked recipes", async () => {
  const c = setup();
  await expect(
    c.call(c.session, "material-selection", {
      recommendationSetId: c.session.recommendationSetId,
      selectedCatalogIds: ["hainan-coffee"],
    }),
  ).rejects.toThrow();
  await expect(
    c.call(c.session, "load-recipe", { recipeId: "pandan-coconut" }),
  ).rejects.toMatchObject({ code: "RECIPE_LOCKED" });
  for (let i = 0; i < 3; i++) c.experiences.advance(c.experience.id, "coffee", i);
  let s = c.repo.create(randomUUID(), undefined, c.experience.id);
  s = await c.call(s, "material-selection", {
    recommendationSetId: s.recommendationSetId,
    selectedCatalogIds: ["hainan-coffee"],
  });
  s = await c.call(s, "mix-draft", {
    cupId: "straight_300",
    preferences: null,
    portions: [{ materialId: "hainan-coffee", amountMl: 150 }],
  });
  s = await c.call(s, "simulations", { draftVersion: s.draft.version });
  expect(s.result?.totalMl).toBe(150);
  expect(s.imageId).toBeNull();
});
it("rejects AI invented materials and grams", async () => {
  for (const portion of [
    { materialId: "invented", amountMl: 100 },
    { materialId: "a", amountMl: 0, amountGrams: 30 },
  ]) {
    const c = setup({
      recognize: async () => [],
      estimateAttributes: async () => ({ items: [] }),
      propose: async () => ({
        portions: [portion],
        reason: "test",
        unusedReasons: {},
        unmetGoals: [],
      }),
    });
    const s = await workbench(c);
    await expect(c.call(s, "mix-proposals", { draftVersion: s.draft.version })).rejects.toThrow();
  }
});
