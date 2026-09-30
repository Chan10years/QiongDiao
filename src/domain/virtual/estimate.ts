import { evaluateSafety } from "@/src/safety/evaluate-safety";
import { SAFETY_RULES } from "@/src/safety/rules/catalog";
import {
  getCup,
  VirtualError,
  type DraftInput,
  type Drink,
  type Estimate,
  type Portion,
} from "./model";

// Virtual mixing no longer collects or evaluates allergen information.
const virtualSafetyRules = SAFETY_RULES.filter((rule) => rule.ruleId !== "SAFETY_ALLERGEN");

export function validatePortions(materials: Drink[], portions: Portion[]) {
  if (
    materials.some((item) => item.liquid !== true) ||
    portions.some((item) => item.amountGrams !== undefined)
  )
    throw new VirtualError("LIQUID_REQUIRED", "仅支持按毫升计量的液体，请重新选择材料。", 400);
  const ids = new Set(portions.map((item) => item.materialId));
  if (
    ids.size !== portions.length ||
    ids.size !== materials.length ||
    materials.some((item) => !ids.has(item.id))
  ) {
    throw new VirtualError("INVALID_REQUEST", "配料必须完整对应当前已选饮品。", 400);
  }
  if (
    portions.some(
      (item) => !Number.isSafeInteger(item.amountMl) || item.amountMl < 0 || item.amountMl > 10000,
    )
  ) {
    throw new VirtualError("INVALID_REQUEST", "用量应为非负整数毫升。", 400);
  }
}

export function shrinkToCapacity(portions: Portion[], capacity: number): Portion[] {
  const total = portions.reduce((sum, item) => sum + item.amountMl, 0);
  if (total <= capacity) return portions.map((item) => ({ ...item }));
  const scaled = portions.map((item) => ({
    ...item,
    amountMl: Math.floor((item.amountMl * capacity) / total),
    remainder: (item.amountMl * capacity) % total,
  }));
  let remaining = capacity - scaled.reduce((sum, item) => sum + item.amountMl, 0);
  const ranked = [...scaled].sort(
    (a, b) => b.remainder - a.remainder || (a.materialId < b.materialId ? -1 : 1),
  );
  for (const item of ranked) {
    if (remaining-- <= 0) break;
    item.amountMl += 1;
  }
  return scaled.map(({ materialId, amountMl }) => ({ materialId, amountMl }));
}

const linear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const srgb = (value: number) =>
  Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055));

export function estimateMix(materials: Drink[], draft: DraftInput, executable = true): Estimate {
  validatePortions(materials, draft.portions);
  const allActive = draft.portions
    .filter((item) => item.amountMl > 0)
    .map((portion) => ({
      ...portion,
      drink: materials.find((drink) => drink.id === portion.materialId)!,
    }));
  const active = allActive;
  const totalMl = active.reduce((sum, item) => sum + item.amountMl, 0);
  const cup = getCup(draft.cupId);
  if (executable && totalMl === 0) throw new VirtualError("EMPTY_MIX", "请先添加用量。");
  if (executable && totalMl > cup.capacityMl)
    throw new VirtualError(
      "CAPACITY_EXCEEDED",
      `当前总量 ${totalMl} ml，杯容量 ${cup.capacityMl} ml。`,
    );
  if (allActive.some(({ drink }) => !drink.confirmed || drink.liquid === null))
    throw new VirtualError("SAFETY_BLOCKED", "请先确认所有有效配料都是可饮用的液体。");
  if (active.some(({ drink }) => drink.alcohol === null || drink.abv === null))
    throw new VirtualError("ABV_REQUIRED", "请先确认饮品是否含酒精及瓶身酒精度。");
  const safety = evaluateSafety(
    {
      ingredients: allActive.map(({ drink, amountMl }) => ({
        name: drink.name,
        canonicalName: drink.name,
        category: drink.category,
        volumeMl: amountMl,
        abv: drink.abv,
        confirmed: true,
      })),
    },
    virtualSafetyRules,
  );
  if (executable && safety.level === "BLOCK")
    throw new VirtualError(
      "SAFETY_BLOCKED",
      "当前配料组合未通过规则检查，请调整材料。",
      422,
      safety.hits,
    );
  const missingAttributes: string[] = [];
  const known = (key: "color" | "opacity" | "flavors") => {
    const missing = active.filter(({ drink }) => drink.attributes[key] === null);
    for (const { drink } of missing)
      missingAttributes.push(
        `${drink.name}：${{ color: "颜色", opacity: "透明度", flavors: "风味" }[key]}未知`,
      );
    return active.length > 0 && missing.length === 0;
  };
  let estimatedColor: string | null = null;
  if (known("color")) {
    const channels = [0, 2, 4].map((offset) =>
      srgb(
        active.reduce(
          (sum, { drink, amountMl }) =>
            sum +
            (linear(parseInt(drink.attributes.color!.slice(offset + 1, offset + 3), 16) / 255) *
              amountMl) /
              totalMl,
          0,
        ),
      ),
    );
    estimatedColor = `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  }
  const estimatedOpacity = known("opacity")
    ? active.reduce(
        (sum, { drink, amountMl }) => sum + (drink.attributes.opacity! * amountMl) / totalMl,
        0,
      )
    : null;
  known("flavors");
  const flavors = new Map<string, number>();
  for (const { drink, amountMl } of active)
    for (const tag of drink.attributes.flavors ?? [])
      flavors.set(tag, (flavors.get(tag) ?? 0) + amountMl);
  const flavorTags = [...flavors]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([tag]) => tag);
  return {
    totalMl,
    totalGrams: 0, // Retained only for compatibility with stored results.
    fillRatio: totalMl / cup.capacityMl,
    estimatedColor,
    estimatedOpacity,
    estimatedAbv: totalMl
      ? active.reduce((sum, { drink, amountMl }) => sum + drink.abv! * amountMl, 0) / totalMl
      : null,
    flavorTags,
    missingAttributes,
    safety,
    summary: flavorTags.length
      ? `根据已有资料，可能呈现${flavorTags.join("、")}；视觉与风味均为预估。`
      : "现有资料不足，暂不能预估风味。",
  };
}
