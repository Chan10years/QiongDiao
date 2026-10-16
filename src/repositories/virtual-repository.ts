import type { VirtualSession } from "@/src/domain/virtual/model";
import type { PresetId } from "@/src/domain/agriculture/presets";
export type VirtualMutationResult = {
  session: VirtualSession;
  image?: { imageId: string; objectKey: string };
};
export type VirtualMutationOperation = (
  session: VirtualSession,
) => VirtualSession | VirtualMutationResult | Promise<VirtualSession | VirtualMutationResult>;
export interface VirtualRepository {
  get(id: string): VirtualSession;
  getRecipeUnlocks(experienceId?: string): string[];
  getUnlocks(experienceId?: string): string[];
  create(requestId: string, presetId?: PresetId, experienceId?: string): VirtualSession;
  mutate(
    id: string,
    requestId: string,
    expectedVersion: number,
    input: unknown,
    operation: VirtualMutationOperation,
    options?: { ai?: boolean },
  ): Promise<VirtualSession>;
  findImage(sessionId: string, imageId: string): string;
}
