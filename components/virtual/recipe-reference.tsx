import type { DrinkRecipe } from "@/src/domain/agriculture/experience";
export function RecipeReference({
  recipe,
}: {
  recipe?: Pick<DrinkRecipe, "name" | "sourceUrl" | "sourceNote">;
}) {
  if (!recipe?.sourceNote) return null;
  return (
    <aside
      className="recipe-reference"
      style={{ fontSize: 12, lineHeight: 1.7, margin: "12px 0" }}
      aria-label="配方参考来源"
    >
      <p>{recipe.sourceNote}</p>
      {recipe.sourceUrl && (
        <a href={recipe.sourceUrl} target="_blank" rel="noreferrer">
          查看{recipe.name}参考食谱
        </a>
      )}
    </aside>
  );
}
