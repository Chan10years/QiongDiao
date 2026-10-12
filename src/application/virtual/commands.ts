import { z } from "zod";
import { DraftInputSchema } from "@/src/domain/virtual/model";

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
export const VirtualCommandSchemas = {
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
export type VirtualAction = keyof typeof VirtualCommandSchemas;
