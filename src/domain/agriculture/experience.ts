export interface ExperienceSession {
  id: string;
  progress: Record<string, number>;
  completed: string[];
  liquidIds: string[];
  recipeIds: string[];
  flowVersions?: Record<string, number>;
  pandan?: import("./pandan-flow").PandanProgress;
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
  return result;
}
export interface DrinkRecipe {
  id: string;
  name: string;
  verified: boolean;
  sourceUrl: string | null;
  portions: { catalogId: string; amountMl: number }[];
  steps: string[];
}
// No quantities are invented for the unverified two-liquid recipe.
export const drinkRecipes: readonly DrinkRecipe[] = [
  {
    id: "pandan-coconut",
    name: "斑兰椰奶",
    verified: false,
    sourceUrl: null,
    portions: [],
    steps: [],
  },
];
