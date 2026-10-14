import { z } from "zod";
import type { IngredientCategory } from "@/src/domain/ingredient";
import type { SafetyDecision } from "@/src/safety/types";
import type { PresetId } from "@/src/domain/agriculture/presets";

export const FLOW_VERSION = "hainan_virtual_v1" as const;
export const cups = [
  { id: "straight_300", name: "直身杯", capacityMl: 300, height: 230, width: 142, version: 1 },
  { id: "tall_400", name: "高杯", capacityMl: 400, height: 260, width: 126, version: 1 },
  { id: "short_200", name: "矮杯", capacityMl: 200, height: 164, width: 160, version: 1 },
] as const;
export const CupIdSchema = z.enum(["straight_300", "tall_400", "short_200"]);
export type CupId = z.infer<typeof CupIdSchema>;
export type Cup = (typeof cups)[number];
export const getCup = (id: CupId) => cups.find((cup) => cup.id === id)!;
export const PortionSchema = z
  .object({
    materialId: z.string().min(1),
    amountMl: z.number().int().min(0).max(10000),
    amountGrams: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((portion) => portion.amountGrams === undefined, "仅支持液体毫升用量");
export const PreferencesSchema = z
  .object({
    sweetness: z.number().int().min(1).max(5),
    acidity: z.number().int().min(1).max(5),
    body: z.number().int().min(1).max(5),
    alcoholIntensity: z.number().int().min(1).max(5).optional(),
  })
  .strict()
  .nullable();
export const DraftInputSchema = z
  .object({
    cupId: CupIdSchema,
    portions: z.array(PortionSchema).max(55),
    preferences: PreferencesSchema,
  })
  .strict();
export type DraftInput = z.infer<typeof DraftInputSchema>;
export type Draft = DraftInput & {
  version: number;
  source: "manual" | "ai";
  proposalId: string | null;
};
export type Portion = z.infer<typeof PortionSchema>;
export const portionAmount = (portion: Portion) => portion.amountMl;
export const portionUnit = (portion: Portion) => {
  void portion;
  return "ml";
};
// Playback and the actual making guide use the same selected-liquid order.
export const preparationPortions = (portions: Portion[]) =>
  portions.filter((portion) => portion.amountMl > 0);
export const PreparationSchema = z.enum(["raw", "dry", "ready"]);
export type State =
  | "SCAN"
  | "CONFIRM"
  | "LOCAL_SELECTION"
  | "WORKBENCH"
  | "RESULT"
  | "TASTE_FEEDBACK"
  | "TASTE_PROPOSAL";
export interface Attributes {
  color: string | null;
  opacity: number | null;
  flavors: string[] | null;
  allergens: string[] | null;
  version: number;
  provenance: string | null;
}
export interface Drink {
  id: string;
  name: string;
  category: IngredientCategory;
  source: "captured" | "manual" | "hainan_catalog";
  catalogId: string | null;
  liquid: boolean | null;
  preparation?: z.infer<typeof PreparationSchema>;
  preparationNote?: string;
  alcohol: boolean | null;
  abv: number | null;
  confirmed: boolean;
  attributes: Attributes;
}
export interface CatalogDrink extends Drink {
  enabled: boolean;
  reviewed: boolean;
  regionalSource: string;
  regionalDescription: string;
  image: string | null;
  imageRights: string | null;
  priority: number;
}
export const unknownAttributes = (): Attributes => ({
  color: null,
  opacity: null,
  flavors: null,
  allergens: null,
  version: 1,
  provenance: null,
});
export interface Estimate {
  totalMl: number;
  totalGrams?: number;
  fillRatio: number;
  estimatedColor: string | null;
  estimatedOpacity: number | null;
  estimatedAbv: number | null;
  flavorTags: string[];
  missingAttributes: string[];
  summary: string;
  safety: SafetyDecision;
}
export interface MixResult extends Estimate {
  referenceRecipe?: { name: string; sourceUrl: string | null; sourceNote?: string };
  id: string;
  recipeId: string;
  recipeVersion: number;
  parentRecipeId: string | null;
  feedbackId: string | null;
  draftVersion: number;
  cup: Cup;
  materials: Drink[];
  portions: Portion[];
  source: Draft["source"];
  engineVersion: string;
}
export const DeltasSchema = z
  .object({
    sweetness: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
    acidity: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
    body: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
    alcoholIntensity: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
  })
  .strict();
export interface TasteFeedback {
  id: string;
  resultId: string;
  recipeId: string;
  tasted: true;
  consistency: "same" | "changed" | "uncertain";
  deltas: z.infer<typeof DeltasSchema>;
  notes: string;
  satisfied: boolean;
}
export interface Proposal {
  id: string;
  baseDraftVersion: number;
  baseResultId: string | null;
  feedbackId: string | null;
  portions: Portion[];
  reason: string;
  unusedReasons: Record<string, string>;
  unmetGoals: string[];
  status: "pending" | "accepted" | "dismissed";
}
export interface VirtualSession {
  id: string;
  experienceId?: string;
  availableRecipeIds?: string[];
  recipeId?: string;
  recoveryRequired?: boolean;
  presetId?: PresetId;
  flowVersion: typeof FLOW_VERSION;
  version: number;
  state: State;
  snapshotId: string;
  candidates: Drink[];
  confirmed: Drink[];
  materials: Drink[];
  recommendationSetId: string;
  recommendations: CatalogDrink[];
  draft: Draft;
  result: MixResult | null;
  proposal: Proposal | null;
  feedback: TasteFeedback | null;
  feedbackHistory: TasteFeedback[];
  imageId: string | null;
}
export class VirtualError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 422,
    public details?: unknown,
  ) {
    super(message);
  }
}
