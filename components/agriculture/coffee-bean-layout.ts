/** An asymmetric spread on the basin floor, ordered from back to front for overlap. */
export const COFFEE_BASIN_OPENING = { y: -32, rx: 158, ry: 58 };
const beans = [
  [-67, -40, -24, 0.88],
  [-40, -42, 8, 0.9],
  [-12, -45, 67, 0.89],
  [16, -42, -39, 0.91],
  [43, -38, 41, 0.9],
  [71, -31, -12, 0.88],
  [-91, -23, 28, 0.94],
  [-64, -26, -71, 0.96],
  [-38, -28, -6, 0.97],
  [-10, -28, 18, 1],
  [19, -29, -17, 0.95],
  [46, -25, -83, 0.91],
  [77, -18, 14, 0.92],
  [90, -21, -28, 0.86],
  [-79, -18, 57, 0.93],
  [-59, -10, 22, 1],
  [-32, -13, -34, 1.03],
  [-6, -12, 65, 1.01],
  [24, -12, 9, 0.97],
  [53, -12, -31, 0.94],
  [70, -17, 52, 0.9],
  [-48, -19, 44, 0.93],
  [-22, -20, -12, 1.02],
  [5, -22, -47, 0.94],
  [33, -20, 62, 0.92],
  [6, -4, -42, 0.98],
  [-20, -5, 24, 0.93],
  [32, -5, -16, 0.94],
] as const;

export const COFFEE_FLOOR_BEANS = beans
  .map(([x, y, angle, scale], id) => ({ id, x, y, angle, scale }))
  .sort((a, b) => a.y - b.y);

export function coffeeFloorBean(
  bean: (typeof COFFEE_FLOOR_BEANS)[number],
  phase: string,
  progress: number,
  toolX: number,
  holding: boolean,
) {
  // The same compact pile carries from washing into drying, then opens out with the rake.
  const spread = phase === "dry" ? 0.78 + progress * 0.22 : phase === "wash" ? 0.78 : 1;
  const x = bean.x * spread;
  const y = -22 + (bean.y + 22) * (0.85 + spread * 0.15);
  const nearBrush = Math.max(0, 1 - Math.abs(x - (toolX - 430) / 2) / 60);
  const motion = phase === "wash" && holding ? (toolX - 430) * 0.018 * nearBrush : 0;
  return {
    x: x + motion,
    y: y + motion * 0.12,
    angle: bean.angle + motion * 1.8,
    scale: bean.scale,
  };
}
