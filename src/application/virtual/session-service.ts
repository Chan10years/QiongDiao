import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recommendDrinks, drinkCatalog } from "@/src/domain/virtual/catalog";
import { estimateMix, validatePortions } from "@/src/domain/virtual/estimate";
import {
  DeltasSchema,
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
    liquid: z.boolean(),
    alcohol: z.boolean(),
    abv: z.number().min(0).max(100).nullable(),
    energy: z.boolean().default(false),
  }),
  ingredients: base.extend({
    snapshotId: z.string().uuid(),
    retainedItemIds: z.array(z.string().uuid()).min(1).max(50),
    edits: z
      .array(z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(120) }).strict())
      .max(50),
    answers: z.array(answer).max(50),
  }),
  "material-selection": base.extend({
    recommendationSetId: z.string().uuid(),
    selectedCatalogIds: z.array(z.string()).max(5),
  }),
  "mix-draft": base.extend(DraftInputSchema.shape),
  "mix-proposals": base.extend({ draftVersion: z.number().int() }),
  simulations: base.extend({
    draftVersion: z.number().int(),
    proposalId: z.string().uuid().optional(),
    acknowledgedWarningIds: z.array(z.string()).default([]),
  }),
  navigate: base.extend({
    target: z.enum(["SCAN", "CONFIRM", "LOCAL_SELECTION", "WORKBENCH", "RESULT", "TASTE_FEEDBACK"]),
  }),
  "taste-feedback": base.extend({
    resultId: z.string().uuid(),
    recipeId: z.string().uuid(),
    tasted: z.literal(true),
    consistency: z.enum(["same", "changed", "uncertain"]),
    deltas: DeltasSchema,
    notes: z.string().trim().max(500),
    satisfied: z.boolean().default(false),
  }),
  "taste-proposals": base.extend({ feedbackId: z.string().uuid() }),
  "accept-taste": base.extend({
    proposalId: z.string().uuid(),
    acknowledgedWarningIds: z.array(z.string()).default([]),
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
  if (
    item.liquid !== true ||
    ["non_food", "medicine", "fruit", "herb", "ice", "sweetener"].includes(item.category)
  )
    throw new VirtualError("SAFETY_BLOCKED", `${item.name}：本版仅支持已确认可饮用的液体。`);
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
function makeResult(s: VirtualSession, acknowledged: string[], taste = false) {
  const estimate = checkWarnings(s, s.draft.portions, acknowledged);
  const previous = taste ? s.result : null;
  s.result = {
    ...estimate,
    id: randomUUID(),
    recipeId: randomUUID(),
    recipeVersion: previous ? previous.recipeVersion + 1 : 1,
    parentRecipeId: previous?.recipeId ?? null,
    feedbackId: taste ? s.feedback!.id : null,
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
            requireState(s, "SCAN", "CONFIRM");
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
            s.recommendations = recommendDrinks(this.catalog, s.confirmed);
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
              const item = recommendDrinks(this.catalog, s.confirmed).find(
                (entry) => entry.id === id,
              );
              if (!item || !s.recommendations.some((entry) => entry.id === id))
                throw new VirtualError("INVALID_REQUEST", "推荐材料已失效。", 400);
              return { ...item, confirmed: true, source: "hainan_catalog" as const };
            });
            s.materials = [...s.confirmed, ...local];
            s.draft.portions = s.materials.map((item) => ({
              materialId: item.id,
              amountMl:
                s.draft.portions.find((portion) => portion.materialId === item.id)?.amountMl ?? 0,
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
          case "mix-proposals":
          case "taste-proposals": {
            const taste = action === "taste-proposals";
            requireState(s, taste ? "TASTE_FEEDBACK" : "WORKBENCH");
            if (taste) {
              const p = commands["taste-proposals"].parse(input);
              if (
                !s.feedback ||
                p.feedbackId !== s.feedback.id ||
                !s.result ||
                s.feedback.resultId !== s.result.id ||
                s.feedback.consistency !== "same"
              )
                throw new VirtualError(
                  "BASIS_UNCERTAIN",
                  "请回工作台修正实际配方后，再尝试下一版。",
                );
              if (
                s.feedback.satisfied ||
                (!Object.values(s.feedback.deltas).some(Boolean) && !s.feedback.notes)
              )
                throw new VirtualError("NO_CHANGE", "现在就挺好，无需生成重复配方。");
            } else if (commands["mix-proposals"].parse(input).draftVersion !== s.draft.version)
              throw new VirtualError("PROPOSAL_STALE", "配比已变化，请重新获取建议。", 409);
            const validate = (p: ProposalOutput) => this.validateProposal(s, p, taste);
            const output = await this.provider.propose(s, taste, validate);
            validate(output);
            s.proposal = {
              ...output,
              id: randomUUID(),
              baseDraftVersion: s.draft.version,
              baseResultId: taste ? s.result!.id : null,
              feedbackId: taste ? s.feedback!.id : null,
              status: "pending",
            };
            if (taste) s.state = "TASTE_PROPOSAL";
            break;
          }
          case "simulations":
          case "accept-taste": {
            const taste = action === "accept-taste";
            requireState(s, taste ? "TASTE_PROPOSAL" : "WORKBENCH");
            const p = taste
              ? commands["accept-taste"].parse(input)
              : commands.simulations.parse(input);
            if ("draftVersion" in p && p.draftVersion !== s.draft.version)
              throw new VirtualError("PROPOSAL_STALE", "配比已变化。", 409);
            for (const material of s.materials.filter((item) => item.source === "hainan_catalog")) {
              const current = this.catalog.find(
                (entry) => entry.id === material.id && entry.enabled && entry.reviewed,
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
                proposal.baseDraftVersion !== s.draft.version ||
                (taste && proposal.baseResultId !== s.result?.id)
              )
                throw new VirtualError("PROPOSAL_STALE", "建议已过期，请重新获取。", 409);
              this.validateProposal(s, proposal, taste);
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
            makeResult(s, p.acknowledgedWarningIds, taste);
            break;
          }
          case "navigate": {
            const { target } = commands.navigate.parse(input);
            const allowed: Partial<Record<State, State[]>> = {
              SCAN: ["CONFIRM"],
              CONFIRM: ["SCAN"],
              LOCAL_SELECTION: ["CONFIRM"],
              WORKBENCH: ["LOCAL_SELECTION", "CONFIRM"],
              RESULT: ["WORKBENCH", "TASTE_FEEDBACK"],
              TASTE_FEEDBACK: ["RESULT", "WORKBENCH"],
              TASTE_PROPOSAL: ["RESULT", "WORKBENCH"],
            };
            if (!allowed[s.state]?.includes(target))
              throw new VirtualError("INVALID_STATE", "不能跳过当前步骤。", 409);
            if (target === "TASTE_FEEDBACK") s.feedback = null;
            if (s.proposal?.status === "pending" && target !== "TASTE_FEEDBACK")
              s.proposal.status = "dismissed";
            s.state = target;
            break;
          }
          case "taste-feedback": {
            requireState(s, "TASTE_FEEDBACK");
            const p = commands["taste-feedback"].parse(input);
            if (!s.result || p.resultId !== s.result.id || p.recipeId !== s.result.recipeId)
              throw new VirtualError("PROPOSAL_STALE", "试饮依据已变化。", 409);
            if (s.result.estimatedAbv === 0 && p.deltas.alcoholIntensity !== 0)
              throw new VirtualError("INVALID_REQUEST", "无酒精配方不调整酒感。", 400);
            s.feedback = {
              id: randomUUID(),
              resultId: p.resultId,
              recipeId: p.recipeId,
              tasted: true,
              consistency: p.consistency,
              deltas: p.deltas,
              notes: p.notes,
              satisfied: p.satisfied,
            };
            s.feedbackHistory.push(s.feedback);
            if (p.satisfied) s.state = "RESULT";
            break;
          }
        }
        return s;
      },
    );
  }
  private validateProposal(s: VirtualSession, p: ProposalOutput | Proposal, taste: boolean) {
    estimateMix(s.materials, { ...s.draft, portions: p.portions });
    if (p.portions.some((item) => item.amountMl === 0 && !p.unusedReasons[item.materialId]))
      throw new VirtualError("INVALID_PROPOSAL", "建议缺少未使用材料的说明。");
    if (taste) {
      if (
        p.portions.reduce((sum, item) => sum + item.amountMl, 0) !== s.result!.totalMl ||
        p.portions.some(
          (item) =>
            item.amountMl > 0 &&
            !s.result!.portions.some(
              (base) => base.materialId === item.materialId && base.amountMl > 0,
            ),
        )
      )
        throw new VirtualError("INVALID_PROPOSAL", "下一版必须保持实际基准的材料和总量。");
      if (
        p.portions.every(
          (item) =>
            s.draft.portions.find((base) => base.materialId === item.materialId)?.amountMl ===
            item.amountMl,
        )
      )
        throw new VirtualError("NO_CHANGE", "当前材料难以实现这次调整。");
    }
  }
}
