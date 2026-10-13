import { drinkRecipes, type DrinkRecipe } from "@/src/domain/agriculture/experience";
import type { VirtualSession } from "./model";
import type { LegacyVirtualSessionSnapshot } from "./legacy-snapshot";
import { drinkCatalog } from "./catalog";
// Normalize a copy at the read boundary; historical database snapshots remain untouched.
export function normalizeSession(
  input: LegacyVirtualSessionSnapshot,
  recipes: readonly DrinkRecipe[] = drinkRecipes,
): VirtualSession {
  const value: VirtualSession = {
    ...structuredClone(input),
    state:
      input.state === "TASTE_FEEDBACK" || input.state === "TASTE_PROPOSAL"
        ? input.result
          ? "RESULT"
          : "WORKBENCH"
        : input.state,
  };
  for (const list of [value.materials, value.confirmed, value.candidates])
    for (const { attributes } of list)
      if (
        attributes.provenance?.startsWith("ai-attributes:") &&
        attributes.color === null &&
        attributes.opacity === null &&
        attributes.flavors === null
      )
        attributes.provenance = null;
  // Retire obsolete notices in saved results without rewriting historical snapshots.
  if (value.result) {
    value.result.missingAttributes = value.result.missingAttributes.filter(
      (item) => !item.endsWith("过敏原资料未知"),
    );
    const safety = value.result.safety;
    safety.hits = safety.hits.filter((hit) => hit.ruleId !== "SAFETY_ALLERGEN");
    safety.level = safety.hits.some((hit) => hit.level === "BLOCK")
      ? "BLOCK"
      : safety.hits.some((hit) => hit.level === "WARN")
        ? "WARN"
        : "ALLOW";
  }
  const invalid =
    (!!value.recipeId &&
      !recipes.some((recipe) => recipe.id === value.recipeId && recipe.verified)) ||
    value.materials.some(
      (item) =>
        item.liquid !== true ||
        (item.source === "hainan_catalog" &&
          !drinkCatalog.some((entry) => entry.id === item.id && entry.enabled && entry.reviewed)),
    ) ||
    value.draft.portions.some((item) => item.amountGrams !== undefined) ||
    !!value.result?.portions.some((item) => item.amountGrams !== undefined) ||
    !!value.result?.materials.some((item) => item.liquid !== true) ||
    (!value.experienceId && value.presetId === "pandan");
  if (invalid) {
    value.recoveryRequired = true;
    return value;
  }
  return value;
}
