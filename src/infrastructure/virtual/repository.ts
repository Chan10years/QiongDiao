import { drinkRecipes, type DrinkRecipe } from "@/src/domain/agriculture/experience";
import { normalizeSession } from "@/src/domain/virtual/compatibility";
import { ExperienceStore } from "./experience-store";
import { drinkCatalog, recommendDrinks } from "@/src/domain/virtual/catalog";
import { and, eq, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { fingerprintRequest } from "@/src/application/idempotency";
import { FLOW_VERSION, VirtualError, type VirtualSession } from "@/src/domain/virtual/model";
import type { AppDatabase } from "@/src/infrastructure/db/client";
import {
  virtualImages,
  virtualAiLeases,
  virtualRequests,
  virtualResults,
  virtualSessions,
} from "@/src/infrastructure/db/schema";
import type {
  VirtualRepository,
  VirtualMutationOperation,
} from "@/src/repositories/virtual-repository";
import type { PresetId } from "@/src/domain/agriculture/presets";

export class DrizzleVirtualRepository implements VirtualRepository {
  constructor(
    private db: AppDatabase,
    private recipes: readonly DrinkRecipe[] = drinkRecipes,
  ) {}
  get(id: string): VirtualSession {
    const row = this.db.select().from(virtualSessions).where(eq(virtualSessions.id, id)).get();
    if (!row) throw new VirtualError("NOT_FOUND", "找不到这次调饮。", 404);
    return normalizeSession(JSON.parse(row.snapshotJson), this.recipes);
  }
  getRecipeUnlocks(experienceId?: string) {
    return experienceId ? new ExperienceStore(this.db).get(experienceId).recipeIds : [];
  }
  getUnlocks(experienceId?: string) {
    return experienceId ? new ExperienceStore(this.db).get(experienceId).liquidIds : [];
  }
  create(requestId: string, presetId?: PresetId, experienceId?: string): VirtualSession {
    return this.db.transaction((tx) => {
      const fingerprint = fingerprintRequest({
        operation: "create",
        experienceId,
        flowVersion: FLOW_VERSION,
        ...(presetId ? { presetId } : {}),
      });
      const existing = tx
        .select()
        .from(virtualRequests)
        .where(eq(virtualRequests.requestId, requestId))
        .get();
      if (existing) {
        if (existing.fingerprint !== fingerprint || !existing.responseJson)
          throw new VirtualError("IDEMPOTENCY_KEY_REUSED", "请求标识已被使用。", 409);
        return normalizeSession(JSON.parse(existing.responseJson), this.recipes);
      }
      const session: VirtualSession = {
        id: randomUUID(),
        ...(presetId ? { presetId } : {}),
        flowVersion: FLOW_VERSION,
        version: 0,
        state: "LOCAL_SELECTION",
        availableRecipeIds: this.getRecipeUnlocks(experienceId),
        experienceId,
        snapshotId: randomUUID(),
        candidates: [],
        confirmed: [],
        materials: [],
        recommendationSetId: randomUUID(),
        recommendations: recommendDrinks(drinkCatalog, [], this.getUnlocks(experienceId)),
        draft: {
          version: 0,
          cupId: "straight_300",
          portions: [],
          preferences: null,
          source: "manual",
          proposalId: null,
        },
        result: null,
        proposal: null,
        feedback: null,
        feedbackHistory: [],
        imageId: null,
      };
      tx.insert(virtualSessions)
        .values({ id: session.id, version: 0, snapshotJson: JSON.stringify(session) })
        .run();
      tx.insert(virtualRequests)
        .values({
          requestId,
          fingerprint,
          owner: "create",
          expiresAt: 0,
          responseJson: JSON.stringify(session),
        })
        .run();
      return session;
    });
  }
  async mutate(
    id: string,
    requestId: string,
    expectedVersion: number,
    input: unknown,
    operation: VirtualMutationOperation,
    options: { ai?: boolean } = {},
  ) {
    const fingerprint = fingerprintRequest({ id, expectedVersion, input });
    const owner = randomUUID();
    const prepared = this.db.transaction(
      (tx) => {
        const existing = tx
          .select()
          .from(virtualRequests)
          .where(eq(virtualRequests.requestId, requestId))
          .get();
        if (existing) {
          if (existing.fingerprint !== fingerprint)
            throw new VirtualError("IDEMPOTENCY_KEY_REUSED", "同一请求标识不能用于不同内容。", 409);
          if (existing.responseJson)
            return { replay: normalizeSession(JSON.parse(existing.responseJson)) };
          if (existing.expiresAt > Date.now())
            throw new VirtualError("REQUEST_IN_PROGRESS", "这次操作仍在处理中，请稍后重试。", 409);
          tx.delete(virtualRequests).where(eq(virtualRequests.requestId, requestId)).run();
        }
        const session = this.get(id);
        if (session.version !== expectedVersion)
          throw new VirtualError("VERSION_CONFLICT", "配比已在其他页面更新，请载入最新内容。", 409);
        if (options.ai) {
          const active = tx
            .select()
            .from(virtualAiLeases)
            .where(eq(virtualAiLeases.sessionId, id))
            .get();
          if (active && active.expiresAt > Date.now())
            throw new VirtualError(
              "REQUEST_IN_PROGRESS",
              "这次调饮的 AI 仍在处理中，请稍后重试。",
              409,
            );
          tx.insert(virtualAiLeases)
            .values({ sessionId: id, owner, expiresAt: Date.now() + 90000 })
            .onConflictDoUpdate({
              target: virtualAiLeases.sessionId,
              set: { owner, expiresAt: Date.now() + 90000 },
            })
            .run();
        }
        tx.insert(virtualRequests)
          .values({ requestId, fingerprint, owner, expiresAt: Date.now() + 90000 })
          .run();
        return { session };
      },
      { behavior: "immediate" },
    );
    if (prepared.replay) return prepared.replay;
    try {
      // External calls run outside the transaction. A CAS and request lease guard late writes.
      const mutation = await operation(structuredClone(prepared.session!));
      const next = "session" in mutation ? mutation.session : mutation;
      const image = "session" in mutation ? mutation.image : undefined;
      return this.db.transaction((tx) => {
        const lease = tx
          .select()
          .from(virtualRequests)
          .where(eq(virtualRequests.requestId, requestId))
          .get();
        if (!lease || lease.owner !== owner || lease.expiresAt <= Date.now())
          throw new VirtualError("PROPOSAL_STALE", "操作已过期，请重新操作。", 409);
        if (options.ai) {
          const active = tx
            .select()
            .from(virtualAiLeases)
            .where(eq(virtualAiLeases.sessionId, id))
            .get();
          if (!active || active.owner !== owner || active.expiresAt <= Date.now())
            throw new VirtualError("PROPOSAL_STALE", "AI 操作已过期，请重新操作。", 409);
        }
        next.version = expectedVersion + 1;
        const updated = tx
          .update(virtualSessions)
          .set({ version: next.version, snapshotJson: JSON.stringify(next) })
          .where(and(eq(virtualSessions.id, id), eq(virtualSessions.version, expectedVersion)))
          .run();
        if (!updated.changes)
          throw new VirtualError("VERSION_CONFLICT", "配比已变化，请重新操作。", 409);
        if (image)
          tx.insert(virtualImages)
            .values({ id: image.imageId, sessionId: id, objectKey: image.objectKey })
            .run();
        if (next.result)
          tx.insert(virtualResults)
            .values({
              id: next.result.id,
              sessionId: id,
              snapshotJson: JSON.stringify(next.result),
            })
            .onConflictDoNothing()
            .run();
        tx.update(virtualRequests)
          .set({ responseJson: JSON.stringify(next) })
          .where(eq(virtualRequests.requestId, requestId))
          .run();
        return next;
      });
    } catch (error) {
      this.db
        .delete(virtualRequests)
        .where(
          and(
            eq(virtualRequests.requestId, requestId),
            eq(virtualRequests.owner, owner),
            isNull(virtualRequests.responseJson),
          ),
        )
        .run();
      throw error;
    } finally {
      if (options.ai)
        this.db
          .delete(virtualAiLeases)
          .where(and(eq(virtualAiLeases.sessionId, id), eq(virtualAiLeases.owner, owner)))
          .run();
    }
  }
  findImage(sessionId: string, imageId: string) {
    const row = this.db
      .select()
      .from(virtualImages)
      .where(and(eq(virtualImages.id, imageId), eq(virtualImages.sessionId, sessionId)))
      .get();
    if (!row) throw new VirtualError("NOT_FOUND", "照片不属于当前会话。", 404);
    return row.objectKey;
  }
}
