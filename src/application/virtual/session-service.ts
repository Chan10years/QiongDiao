import { drinkRecipes, type DrinkRecipe } from "@/src/domain/agriculture/experience";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recommendDrinks, drinkCatalog } from "@/src/domain/virtual/catalog";
import { estimateMix, validatePortions } from "@/src/domain/virtual/estimate";
import {
  portionAmount,
  DraftInputSchema,
  getCup,
  unknownAttributes,
  VirtualError,
  type CatalogDrink,
  type Drink,
  type Proposal,
  type State,
  type VirtualSession,
} from "@/src/domain/virtual/model";
import type { VirtualProvider, ProposalOutput } from "@/src/providers/virtual-provider";
import type { VirtualRepository } from "@/src/repositories/virtual-repository";

const meta = { requestId: z.string().uuid(), expectedVersion: z.number().int().min(0) };
const base = z.object(meta).strict();
const answer = z
  .object({
    id: z.string().uuid(),
    liquid: z.boolean().optional(),
    alcohol: z.boolean().optional(),
    abv: z.number().min(0).max(100).optional(),
  })
  .strict();
const commands = {
  manual: base,
  "estimate-attributes": base,
  "add-drink": base.extend({
    name: z.string().trim().min(1).max(120),
    liquid: z.literal(true),
    alcohol: z.boolean(),
    abv: z.number().min(0).max(100).nullable(),
    energy: z.boolean().default(false),
  }),
  ingredients: base.extend({
    snapshotId: z.string().uuid(),
    retainedItemIds: z.array(z.string().uuid()).max(50),
    edits: z
      .array(z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(120) }).strict())
      .max(50),
    answers: z.array(answer).max(50),
  }),
  "material-selection": base.extend({
    recommendationSetId: z.string().uuid(),
    selectedCatalogIds: z.array(z.string()).max(5),
  }),
  "load-recipe": base.extend({ recipeId: z.string(), replaceDraft: z.boolean().default(false) }),
  "mix-draft": base.extend(DraftInputSchema.shape),
  "mix-proposals": base.extend({ draftVersion: z.number().int() }),
  simulations: base.extend({
    draftVersion: z.number().int(),
    proposalId: z.string().uuid().optional(),
    acknowledgedWarningIds: z.array(z.string()).default([]),
  }),
  navigate: base.extend({
    target: z.enum(["SCAN", "CONFIRM", "LOCAL_SELECTION", "WORKBENCH", "RESULT"]),
  }),
} as const;
export type VirtualAction = keyof typeof commands;
function requireState(s: VirtualSession, ...states: State[]) {
  if (!states.includes(s.state))
    throw new VirtualError("INVALID_STATE", "当前步骤不能执行此操作。", 409);
}
function invalidate(s: VirtualSession) {
  s.result = null;
  if (s.proposal) s.proposal.status = "dismissed";
  s.feedback = null;
}
function checkDrink(item: Drink) {
  if (item.liquid !== true || ["non_food", "medicine"].includes(item.category))
    throw new VirtualError(
      "LIQUID_REQUIRED",
      `${item.name}：仅支持可饮用液体，请移除固体或录入实际持有的液体制品。`,
    );
  if (
    item.alcohol === null ||
    item.abv === null ||
    (item.alcohol && item.abv <= 0) ||
    (!item.alcohol && item.abv !== 0)
  )
    throw new VirtualError("ABV_REQUIRED", `${item.name}：请确认是否含酒精及瓶身酒精度。`);
}
function checkWarnings(
  s: VirtualSession,
  portions: VirtualSession["draft"]["portions"],
  acknowledged: string[],
) {
  const estimate = estimateMix(s.materials, { ...s.draft, portions });
  const warnings = estimate.safety.hits.filter((hit) => hit.level === "WARN");
  if (warnings.some((hit) => !acknowledged.includes(hit.ruleId)))
    throw new VirtualError(
      "SAFETY_WARNING_REQUIRED",
      "请阅读并确认当前配比的提示。",
      422,
      warnings,
    );
  return estimate;
}
function makeResult(s: VirtualSession, acknowledged: string[], recipes: readonly DrinkRecipe[]) {
  const estimate = checkWarnings(s, s.draft.portions, acknowledged);
  const reference = recipes.find((recipe) => recipe.id === s.recipeId);

  s.result = {
    ...estimate,
    ...(reference
      ? {
          referenceRecipe: {
            name: reference.name,
            sourceUrl: reference.sourceUrl,
            sourceNote: reference.sourceNote,
          },
        }
      : {}),
    id: randomUUID(),
    recipeId: randomUUID(),
    recipeVersion: 1,
    parentRecipeId: null,
    feedbackId: null,
    draftVersion: s.draft.version,
    cup: getCup(s.draft.cupId),
    materials: structuredClone(s.materials),
    portions: structuredClone(s.draft.portions),
    source: s.draft.source,
    engineVersion: "linear-rgb-v1",
  };
  s.state = "RESULT";
}
export class VirtualSessionService {
  constructor(
    private repository: VirtualRepository,
    private provider: VirtualProvider,
    private catalog: readonly CatalogDrink[] = drinkCatalog,
    private recipes: readonly DrinkRecipe[] = drinkRecipes,
  ) {}
  async execute(id: string, action: string, body: unknown) {
    if (!(action in commands)) throw new VirtualError("NOT_FOUND", "没有此操作。", 404);
    const input = commands[action as VirtualAction].parse(body);
    return this.repository.mutate(
      id,
      input.requestId,
      input.expectedVersion,
      { action, ...input },
      async (s) => {
        if (s.recoveryRequired)
          throw new VirtualError(
            "SESSION_RESTART_REQUIRED",
            "旧记录仅供保留，请重新选择液体开始调饮。",
            409,
          );
        const unlocked = this.repository.getUnlocks(s.experienceId);
        if (
          s.materials.some(
            (item) =>
              item.source === "hainan_catalog" && !unlocked.includes(item.catalogId ?? item.id),
          )
        )
          throw new VirtualError(
            "MATERIAL_LOCKED",
            "目录液体尚未在本次体验中解锁，请重新选择材料。",
            403,
          );
        s.availableRecipeIds = this.repository.getRecipeUnlocks(s.experienceId);
        switch (action as VirtualAction) {
          case "estimate-attributes": {
            requireState(s, "WORKBENCH");
            const missing = s.materials.filter(
              (item) =>
                item.source !== "hainan_catalog" &&
                (item.attributes.color === null ||
                  item.attributes.opacity === null ||
                  item.attributes.flavors === null) &&
                !item.attributes.provenance?.startsWith("ai-attributes:"),
            );
            if (!missing.length) break;
            const appearance = await this.provider.estimateAttributes(missing);
            const estimates = new Map(appearance.items.map((item) => [item.materialId, item]));
            // Keep session copies aligned without replacing values already supplied by the catalog or user.
            for (const list of [s.materials, s.confirmed, s.candidates])
              for (const item of list) {
                const estimate = estimates.get(item.id);
                if (!estimate) continue;
                item.attributes.color ??= estimate.color?.toLowerCase() ?? null;
                item.attributes.opacity ??= estimate.opacity;
                item.attributes.flavors ??= estimate.flavors;
                item.attributes.provenance = `ai-attributes:${estimate.basis}`;
                item.attributes.version++;
              }
            break;
          }
          case "manual":
            requireState(s, "SCAN", "CONFIRM", "LOCAL_SELECTION");
            s.state = "CONFIRM";
            break;
          case "add-drink": {
            requireState(s, "CONFIRM");
            const p = commands["add-drink"].parse(input);
            if (s.candidates.length >= 50)
              throw new VirtualError("INVALID_REQUEST", "最多保留 50 项饮品。", 400);
            s.candidates.push({
              id: randomUUID(),
              name: p.name,
              source: "manual",
              catalogId: null,
              category: p.energy ? "energy_drink" : p.alcohol ? "spirit" : "mixer",
              liquid: p.liquid,
              alcohol: p.alcohol,
              abv: p.alcohol ? p.abv : 0,
              confirmed: false,
              attributes: unknownAttributes(),
            });
            s.snapshotId = randomUUID();
            break;
          }
          case "ingredients": {
            requireState(s, "CONFIRM");
            const p = commands.ingredients.parse(input);
            if (p.snapshotId !== s.snapshotId)
              throw new VirtualError("VERSION_CONFLICT", "识别列表已变化，请重新核对。", 409);
            if (
              new Set(p.retainedItemIds).size !== p.retainedItemIds.length ||
              p.retainedItemIds.some((id) => !s.candidates.some((item) => item.id === id)) ||
              [...p.edits, ...p.answers].some((item) => !p.retainedItemIds.includes(item.id))
            )
              throw new VirtualError("INVALID_REQUEST", "材料不属于当前识别列表。", 400);
            s.confirmed = p.retainedItemIds.map((id) => {
              const item = structuredClone(s.candidates.find((drink) => drink.id === id)!);
              const edit = p.edits.find((entry) => entry.id === id);
              if (edit && edit.name !== item.name) {
                item.name = edit.name;
                item.catalogId = null;
                item.category = "unknown";
                item.liquid = null;
                item.alcohol = null;
                item.abv = null;
                item.attributes = unknownAttributes();
                delete item.preparation;
                delete item.preparationNote;
              }
              const response = p.answers.find((entry) => entry.id === id);
              if (response) {
                if (response.liquid !== undefined) item.liquid = response.liquid;
                if (response.alcohol !== undefined) {
                  item.alcohol = response.alcohol;
                  item.abv = response.alcohol ? (response.abv ?? null) : 0;
                }
                if (response.abv !== undefined && item.alcohol === true) item.abv = response.abv;
                if (item.category === "unknown" && item.liquid)
                  item.category = item.alcohol ? "spirit" : "mixer";
              }
              checkDrink(item);
              item.confirmed = true;
              return item;
            });
            s.candidates = structuredClone(s.confirmed);
            s.recommendations = recommendDrinks(this.catalog, s.confirmed, unlocked);
            s.recommendationSetId = randomUUID();
            s.state = "LOCAL_SELECTION";
            // Apply removals immediately, while preserving still-selected virtual materials until selection.
            s.materials = [
              ...s.confirmed,
              ...s.materials.filter((item) => item.source === "hainan_catalog"),
            ];
            s.draft.portions = s.materials.map((item) => ({
              materialId: item.id,
              amountMl: s.draft.portions.find((p) => p.materialId === item.id)?.amountMl ?? 0,
            }));
            s.draft.version++;
            s.draft.source = "manual";
            invalidate(s);
            break;
          }
          case "material-selection": {
            requireState(s, "LOCAL_SELECTION");
            const p = commands["material-selection"].parse(input);
            if (p.recommendationSetId !== s.recommendationSetId)
              throw new VirtualError("VERSION_CONFLICT", "推荐已更新，请重新选择。", 409);
            if (new Set(p.selectedCatalogIds).size !== p.selectedCatalogIds.length)
              throw new VirtualError("INVALID_REQUEST", "不能重复选择材料。", 400);
            const local = p.selectedCatalogIds.map((id) => {
              const item = recommendDrinks(this.catalog, s.confirmed, unlocked).find(
                (entry) => entry.id === id,
              );
              if (!item || !s.recommendations.some((entry) => entry.id === id))
                throw new VirtualError("INVALID_REQUEST", "推荐材料已失效。", 400);
              return { ...item, confirmed: true, source: "hainan_catalog" as const };
            });
            if (!s.confirmed.length && !local.length)
              throw new VirtualError("EMPTY_MATERIALS", "请选择至少一种液体，或拍照添加手边饮料。");
            s.materials = [...s.confirmed, ...local];
            s.draft.portions = s.materials.map((item) => ({
              materialId: item.id,
              amountMl: s.draft.portions.find((p) => p.materialId === item.id)?.amountMl ?? 0,
            }));
            s.draft.version++;
            s.draft.source = "manual";
            invalidate(s);
            s.state = "WORKBENCH";
            break;
          }
          case "mix-draft": {
            requireState(s, "WORKBENCH");
            const p = commands["mix-draft"].parse(input);
            validatePortions(s.materials, p.portions);
            s.draft = {
              cupId: p.cupId,
              portions: p.portions,
              preferences: p.preferences,
              version: s.draft.version + 1,
              source: "manual",
              proposalId: s.draft.proposalId,
            };
            invalidate(s);
            break;
          }
          case "mix-proposals": {
            requireState(s, "WORKBENCH");
            if (commands["mix-proposals"].parse(input).draftVersion !== s.draft.version)
              throw new VirtualError("PROPOSAL_STALE", "配比已变化。", 409);
            const validate = (p: ProposalOutput) => this.validateProposal(s, p);
            const output = await this.provider.propose(s, validate);
            validate(output);
            s.proposal = {
              ...output,
              id: randomUUID(),
              baseDraftVersion: s.draft.version,
              baseResultId: null,
              feedbackId: null,
              status: "pending",
            };
            break;
          }
          case "load-recipe": {
            requireState(s, "LOCAL_SELECTION", "WORKBENCH");
            const p = commands["load-recipe"].parse(input);
            const recipe = this.recipes.find((r) => r.id === p.recipeId && r.verified);
            if (!recipe || !this.repository.getRecipeUnlocks(s.experienceId).includes(p.recipeId))
              throw new VirtualError("RECIPE_LOCKED", "配方尚未核验或解锁。", 403);
            if (s.draft.portions.some((p) => p.amountMl > 0) && !p.replaceDraft)
              throw new VirtualError(
                "DRAFT_REPLACEMENT_REQUIRED",
                "载入配方将替换当前用量，请确认。",
                409,
              );
            const bases = recipe.portions.map((p) => {
              const item = this.catalog.find(
                (c) => c.id === p.catalogId && c.enabled && c.reviewed && unlocked.includes(c.id),
              );
              if (!item) throw new VirtualError("RECIPE_LOCKED", "配方原料尚未解锁。", 403);
              return { ...item, confirmed: true, source: "hainan_catalog" as const };
            });
            s.materials = Array.from(
              new Map(
                [...s.materials, ...s.confirmed, ...bases].map((m) => [m.catalogId ?? m.id, m]),
              ).values(),
            );
            const portions = s.materials.map((m) => ({
              materialId: m.id,
              amountMl:
                recipe.portions.find((p) => p.catalogId === (m.catalogId ?? m.id))?.amountMl ?? 0,
            }));
            const total = portions.reduce((n, p) => n + p.amountMl, 0);
            const cupId = total <= 300 ? "straight_300" : total <= 400 ? "tall_400" : null;
            if (!cupId) throw new VirtualError("CAPACITY_EXCEEDED", "这份配方超过现有杯型容量。");
            validatePortions(s.materials, portions);
            s.draft = {
              ...s.draft,
              portions,
              cupId,
              source: "manual",
              proposalId: null,
              version: s.draft.version + 1,
            };
            s.recipeId = recipe.id;
            invalidate(s);
            s.state = "WORKBENCH";
            break;
          }
          case "simulations": {
            requireState(s, "WORKBENCH");
            const p = commands.simulations.parse(input);
            if ("draftVersion" in p && p.draftVersion !== s.draft.version)
              throw new VirtualError("PROPOSAL_STALE", "配比已变化。", 409);
            for (const material of s.materials.filter((item) => item.source === "hainan_catalog")) {
              const current = this.catalog.find(
                (entry) =>
                  entry.id === material.id &&
                  entry.enabled &&
                  entry.reviewed &&
                  unlocked.includes(entry.id),
              );
              if (!current)
                throw new VirtualError(
                  "SAFETY_BLOCKED",
                  `${material.name}已停用，请重新选择材料。`,
                );
              Object.assign(material, structuredClone(current));
            }
            if (p.proposalId) {
              const proposal = s.proposal;
              if (
                !proposal ||
                proposal.id !== p.proposalId ||
                proposal.status !== "pending" ||
                proposal.baseDraftVersion !== s.draft.version
              )
                throw new VirtualError("PROPOSAL_STALE", "建议已过期，请重新获取。", 409);
              this.validateProposal(s, proposal);
              checkWarnings(s, proposal.portions, p.acknowledgedWarningIds);
              s.draft = {
                ...s.draft,
                portions: proposal.portions,
                version: s.draft.version + 1,
                source: "ai",
                proposalId: proposal.id,
              };
              proposal.status = "accepted";
            }
            makeResult(s, p.acknowledgedWarningIds, this.recipes);
            break;
          }
          case "navigate": {
            const { target } = commands.navigate.parse(input);
            const allowed: Partial<Record<State, State[]>> = {
              SCAN: ["CONFIRM", "LOCAL_SELECTION"],
              CONFIRM: ["SCAN", "LOCAL_SELECTION"],
              LOCAL_SELECTION: ["CONFIRM", "SCAN"],
              WORKBENCH: ["LOCAL_SELECTION", "CONFIRM"],
              RESULT: ["WORKBENCH"],
            };
            if (!allowed[s.state]?.includes(target))
              throw new VirtualError("INVALID_STATE", "不能跳过当前步骤。", 409);

            if (s.proposal?.status === "pending") s.proposal.status = "dismissed";
            if (target === "LOCAL_SELECTION") {
              s.recommendations = recommendDrinks(this.catalog, s.confirmed, unlocked);
              s.recommendationSetId = randomUUID();
            }
            s.state = target;
            break;
          }
        }
        return s;
      },
    );
  }
  private validateProposal(s: VirtualSession, p: ProposalOutput | Proposal) {
    estimateMix(s.materials, { ...s.draft, portions: p.portions });
    if (p.portions.some((item) => portionAmount(item) === 0 && !p.unusedReasons[item.materialId]))
      throw new VirtualError("INVALID_PROPOSAL", "建议缺少未使用材料的说明。");
  }
}
