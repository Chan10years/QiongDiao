import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { AppDatabase } from "@/src/infrastructure/db/client";
import { experienceSessions } from "@/src/infrastructure/db/schema";
import { getFarmPreset } from "@/src/domain/agriculture/presets";
import {
  drinkRecipes,
  normalizeOriginProgress,
  type ExperienceSession,
} from "@/src/domain/agriculture/experience";
import { VirtualError } from "@/src/domain/virtual/model";

export class ExperienceStore {
  constructor(private db: AppDatabase) {}
  create(): ExperienceSession {
    const value: ExperienceSession = {
      id: randomUUID(),
      progress: {},
      completed: [],
      liquidIds: [],
      recipeIds: [],
    };
    this.db
      .insert(experienceSessions)
      .values({ id: value.id, snapshotJson: JSON.stringify(value) })
      .run();
    return value;
  }
  get(id: string): ExperienceSession {
    const row = this.db
      .select()
      .from(experienceSessions)
      .where(eq(experienceSessions.id, id))
      .get();
    if (!row)
      throw new VirtualError("EXPERIENCE_EXPIRED", "这次体验已失效，请返回地图开始新体验。", 404);
    return normalizeOriginProgress(JSON.parse(row.snapshotJson));
  }
  advance(id: string, originId: string, step: number): ExperienceSession {
    return this.db.transaction(() => {
      const experience = getFarmPreset(originId);
      if (!experience) throw new VirtualError("NOT_FOUND", "没有这个产地。", 404);
      if (
        experience.kind === "recipe" &&
        !drinkRecipes.find((r) => r.id === experience.recipeId)?.verified
      )
        throw new VirtualError("RECIPE_UNVERIFIED", "配方待核验，暂不开放制作与解锁。", 409);
      const value = this.get(id);
      const current = value.progress[originId] ?? 0;
      if (step < current) return value; // Network retries never award the same material twice.
      if (step !== current || step >= experience.steps.length)
        throw new VirtualError("INVALID_STATE", "请按顺序完成产地体验。", 409);
      value.progress[originId] = current + 1;
      // Intermediate ingredients become usable before the composite recipe is earned.
      value.liquidIds = [
        ...new Set([...value.liquidIds, ...(experience.steps[current].unlockLiquidIds ?? [])]),
      ];
      if (current + 1 === experience.steps.length) {
        value.completed = [...new Set([...value.completed, originId])];
        value.liquidIds = [...new Set([...value.liquidIds, ...experience.unlockLiquidIds])];
        if (experience.recipeId)
          value.recipeIds = [...new Set([...value.recipeIds, experience.recipeId])];
      }
      this.db
        .update(experienceSessions)
        .set({ snapshotJson: JSON.stringify(value) })
        .where(eq(experienceSessions.id, id))
        .run();
      return value;
    });
  }
}
