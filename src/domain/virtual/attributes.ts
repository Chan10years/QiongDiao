import type { Attributes, Drink } from "./model";

export function needsAttributes(drink: Drink): boolean {
  const { color, opacity, flavors } = drink.attributes;
  return (
    drink.source !== "hainan_catalog" && (color === null || opacity === null || flavors === null)
  );
}

export function applyEstimatedAttributes(
  attributes: Attributes,
  estimate: Pick<Attributes, "color" | "opacity" | "flavors"> & {
    basis: "known_product" | "known_category" | "unknown";
  },
): void {
  if (estimate.basis === "unknown") return;
  let changed = false;
  if (attributes.color === null && estimate.color !== null) {
    attributes.color = estimate.color.toLowerCase();
    changed = true;
  }
  if (attributes.opacity === null && estimate.opacity !== null) {
    attributes.opacity = estimate.opacity;
    changed = true;
  }
  if (attributes.flavors === null && estimate.flavors !== null) {
    attributes.flavors = [...estimate.flavors];
    changed = true;
  }
  if (changed) {
    attributes.provenance = `ai-attributes:${estimate.basis}`;
    attributes.version++;
  }
}
