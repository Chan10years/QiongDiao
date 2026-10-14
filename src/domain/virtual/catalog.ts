import type { CatalogDrink, Drink } from "./model";
import { farmPresets } from "@/src/domain/agriculture/presets";
const entries = [
  {
    id: "hainan-coffee",
    name: "兴隆咖啡液",
    origin: "coffee",
    image: "/art/agriculture/drink-coffee.webp",
    color: "#714735",
    flavors: ["咖啡香"],
    opacity: 0.93,
  },
  {
    id: "hainan-tea",
    name: "鹧鸪茶汤",
    origin: "tea",
    image: "/art/agriculture/drink-tea.webp",
    color: "#d99a45",
    flavors: ["茶香"],
    opacity: 0.55,
  },
  {
    id: "hainan-lychee",
    name: "永兴荔枝汁",
    origin: "lychee",
    image: "/art/agriculture/drink-lychee.webp",
    color: "#f2edcd",
    flavors: ["荔枝香"],
    opacity: 0.75,
  },
  {
    id: "hainan-pandan-liquid",
    name: "斑兰原液",
    origin: "pandan",
    image: "/art/agriculture/drink-pandan.webp",
    color: "#a8c978",
    flavors: ["斑兰香"],
    opacity: 0.65,
  },
  {
    id: "hainan-coconut-milk",
    name: "椰奶",
    origin: "pandan",
    image: "/art/agriculture/milk.webp",
    color: "#fff3dd",
    flavors: ["椰香"],
    opacity: 0.95,
  },
];
export const drinkCatalog: readonly CatalogDrink[] = entries.map((entry, priority) => {
  const origin = farmPresets.find((item) => item.id === entry.origin)!;
  return {
    id: entry.id,
    catalogId: entry.id,
    name: entry.name,
    source: "hainan_catalog",
    category: entry.origin === "tea" ? "tea" : "mixer",
    liquid: true,
    alcohol: false,
    abv: 0,
    confirmed: true,
    attributes: {
      color: entry.color,
      opacity: entry.opacity,
      flavors: entry.flavors,
      allergens: null,
      version: 1,
      provenance: "产地液体示意，不代表具体商品检测。",
    },
    enabled: true,
    reviewed: true,
    priority,
    regionalSource:
      entry.id === "hainan-coconut-milk"
        ? "https://drivemehungry.com/how-to-make-homemade-coconut-milk-with-fresh-or-shredded-coconut/"
        : entry.id === "hainan-pandan-liquid"
          ? "https://www.greedygirlgourmet.com/homemade-pandan-juice-recipe/"
          : origin.sources[0].url,
    regionalDescription: origin.place + " · 已加工液体，实际制作需自行备齐。",
    image: entry.image,
    imageRights: "本项目生成的农业插画",
  };
});
export function recommendDrinks(
  catalog: readonly CatalogDrink[],
  captured: Drink[],
  unlocked: readonly string[] = [],
) {
  const existing = new Set(captured.map((item) => item.catalogId).filter(Boolean));
  return catalog
    .filter(
      (item) =>
        unlocked.includes(item.id) &&
        item.enabled &&
        item.reviewed &&
        item.liquid === true &&
        !existing.has(item.id),
    )
    .sort((a, b) => a.priority - b.priority);
}
