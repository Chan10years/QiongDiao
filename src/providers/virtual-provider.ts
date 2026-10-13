import { z } from "zod";
import {
  PortionSchema,
  MAX_CAPTURED_DRINKS,
  MAX_MATERIALS,
  type Drink,
  type VirtualSession,
} from "@/src/domain/virtual/model";
export const ProposalOutputSchema = z
  .object({
    portions: z.array(PortionSchema).min(1).max(MAX_MATERIALS),
    reason: z.string().trim().min(1).max(700),
    unusedReasons: z.record(z.string(), z.string().max(200)),
    unmetGoals: z.array(z.string().max(200)).max(4),
  })
  .strict();
export type ProposalOutput = z.infer<typeof ProposalOutputSchema>;
export const AppearanceOutputSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            materialId: z.string().uuid(),
            color: z
              .string()
              .regex(/^#[0-9a-fA-F]{6}$/)
              .nullable(),
            opacity: z.number().min(0).max(1).nullable(),
            flavors: z.array(z.string().trim().min(1).max(20)).min(1).max(4).nullable(),
            basis: z.enum(["known_product", "known_category", "unknown"]),
          })
          .strict()
          .refine(
            (item) =>
              item.basis !== "unknown" ||
              (item.color === null && item.opacity === null && item.flavors === null),
          ),
      )
      .min(1)
      .max(MAX_CAPTURED_DRINKS),
  })
  .strict();
export type AppearanceOutput = z.infer<typeof AppearanceOutputSchema>;
export interface VirtualProvider {
  recognize(dataUrl: string): Promise<Drink[]>;
  estimateAttributes(materials: Drink[]): Promise<AppearanceOutput>;
  propose(
    session: VirtualSession,
    validate: (proposal: ProposalOutput) => void,
  ): Promise<ProposalOutput>;
}
