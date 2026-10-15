export interface ExperienceSession {
  id: string;
  progress: Record<string, number>;
  completed: string[];
  liquidIds: string[];
  recipeIds: string[];
  flowVersions?: Record<string, number>;
}
/** Five-step tea progress cannot be interpreted as progress through the new three scenes. */
export function normalizeTeaProgress(value: ExperienceSession): ExperienceSession {
  if (value.flowVersions?.tea === 2) return value;
  return {
    ...value,
    progress: { ...value.progress, tea: value.completed.includes("tea") ? 3 : 0 },
    flowVersions: { ...value.flowVersions, tea: 2 },
  };
}
/** Scene counts changed: incomplete legacy runs restart; existing unlocks remain intact. */
export function normalizeOriginProgress(value: ExperienceSession): ExperienceSession {
  let result = normalizeTeaProgress(value);
  for (const origin of ["coffee", "lychee"] as const) {
    if (result.flowVersions?.[origin] === 2) continue;
    result = {
      ...result,
      progress: { ...result.progress, [origin]: result.completed.includes(origin) ? 3 : 0 },
      flowVersions: { ...result.flowVersions, [origin]: 2 },
    };
  }
  return normalizePandanProgress(result);
}
/** The old recipe was a locked placeholder, never a seven-scene completion. */
export function normalizePandanProgress(value: ExperienceSession): ExperienceSession {
  if (value.flowVersions?.pandan === 2) return value;
  if (value.flowVersions?.pandan === 1) {
    // Existing ingredient progress survives moving the final mixing step to the workbench.
    const ready = (value.progress.pandan ?? 0) >= 6;
    return {
      ...value,
      progress:
        "pandan" in value.progress
          ? { ...value.progress, pandan: Math.min(value.progress.pandan, 6) }
          : value.progress,
      completed: ready ? [...new Set([...value.completed, "pandan"])] : value.completed,
      recipeIds: ready ? [...new Set([...value.recipeIds, "pandan-coconut"])] : value.recipeIds,
      flowVersions: { ...value.flowVersions, pandan: 2 },
    };
  }
  return {
    ...value,
    progress: "pandan" in value.progress ? { ...value.progress, pandan: 0 } : value.progress,
    completed: value.completed.filter((id) => id !== "pandan"),
    liquidIds: value.liquidIds.filter(
      (id) => !["hainan-pandan-liquid", "hainan-coconut-milk"].includes(id),
    ),
    recipeIds: value.recipeIds.filter((id) => id !== "pandan-coconut"),
    flowVersions: { ...value.flowVersions, pandan: 2 },
  };
}
export interface DrinkRecipe {
  id: string;
  name: string;
  verified: boolean;
  sourceUrl: string | null;
  sourceNote?: string;
  portions: { catalogId: string; amountMl: number }[];
  steps: string[];
}
// Source review and project adoption do not claim an industry standard or taste validation.
export const drinkRecipes: readonly DrinkRecipe[] = [
  {
    id: "pandan-coconut",
    name: "斑兰椰奶",
    verified: true,
    sourceUrl: "https://www.greedygirlgourmet.com/pandan-milk/",
    sourceNote:
      "项目参考配方，未经实饮验证。参考斑兰奶饮食谱的 1∶1 比例，以椰奶替换奶基底，不另加糖；为项目改编，并非行业标准。",
    portions: [
      { catalogId: "hainan-pandan-liquid", amountMl: 120 },
      { catalogId: "hainan-coconut-milk", amountMl: 120 },
    ],
    steps: [
      "备好可用于饮品的斑兰原液与椰奶；斑兰糖浆、浓缩香精、椰子水不能直接替代。",
      "使用 300 ml 直身杯，先量取并倒入斑兰原液 120 ml。",
      "再量取并倒入椰奶 120 ml，轻轻混匀，共 240 ml，不另加糖。",
    ],
  },
];
