import type { Drink, Portion } from "@/src/domain/virtual/model";

// Illustration tones are separate from saved ingredient estimates. This also
// gives existing mixes the current art direction without rewriting their recipes.
const pandan = { color: "#4b9247", opacity: 0.97 };
const coconut = { color: "#f6f7e8", opacity: 1 };
function tone(material: Drink | undefined) {
  if (material?.source !== "hainan_catalog") return null;
  const id = material.catalogId ?? material.id;
  return id === "hainan-pandan-liquid" ? pandan : id === "hainan-coconut-milk" ? coconut : null;
}

export function pandanMilkAppearance(
  materials: Drink[],
  portions: Portion[],
  fallback: { color: string | null; opacity: number | null },
) {
  const active = portions
    .filter((portion) => portion.amountMl > 0)
    .map((portion) => ({
      amount: portion.amountMl,
      tone: tone(materials.find((material) => material.id === portion.materialId)),
    }));
  if (!active.length || active.some((entry) => !entry.tone)) return { ...fallback, creamy: false };
  const total = active.reduce((sum, entry) => sum + entry.amount, 0);
  const greenShare =
    active.reduce((sum, entry) => sum + (entry.tone === pandan ? entry.amount : 0), 0) / total;
  // A concentrated leaf pigment stays visible in white milk. An illustration
  // curve preserves the pure-ingredient endpoints and still responds to ratio changes.
  const pigment = Math.sqrt(greenShare);
  const color =
    "#" +
    [1, 3, 5]
      .map((offset) => {
        const white = parseInt(coconut.color.slice(offset, offset + 2), 16);
        const green = parseInt(pandan.color.slice(offset, offset + 2), 16);
        return Math.round(white + (green - white) * pigment)
          .toString(16)
          .padStart(2, "0");
      })
      .join("");
  return { color, opacity: 1 - greenShare * (1 - pandan.opacity), creamy: true };
}

export function pandanMilkPourColor(material: Drink | undefined, fallback: string) {
  return tone(material)?.color ?? fallback;
}
