import type { VirtualSession } from "@/src/domain/virtual/model";
import type { PresetId } from "@/src/domain/agriculture/presets";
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
    operation: (session: VirtualSession) => Promise<VirtualSession> | VirtualSession,
  ): Promise<VirtualSession>;
  saveImage(sessionId: string, imageId: string, objectKey: string): void;
  findImage(sessionId: string, imageId: string): string;
}
