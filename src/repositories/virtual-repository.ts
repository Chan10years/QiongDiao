import type { VirtualSession } from "@/src/domain/virtual/model";
export interface VirtualRepository {
  get(id: string): VirtualSession;
  create(requestId: string): VirtualSession;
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
