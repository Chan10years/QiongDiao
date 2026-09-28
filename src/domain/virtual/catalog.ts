import type { CatalogDrink, Drink } from "./model";

// Only reviewed entries belong here. Reference-art labels are not product evidence.
export const drinkCatalog: readonly CatalogDrink[] = [];
export function recommendDrinks(catalog: readonly CatalogDrink[], captured: Drink[]) {
  const existing = new Set(captured.map((item) => item.catalogId).filter(Boolean));
  return catalog
    .filter(
      (item) =>
        item.enabled &&
        item.reviewed &&
        item.liquid === true &&
        item.alcohol !== null &&
        item.abv !== null &&
        item.regionalSource &&
        !existing.has(item.catalogId),
    )
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
    .slice(0, 4);
}
