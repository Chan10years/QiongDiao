export type PandanPoint = { x: number; y: number };
export const PANDAN_JUICE_MS = 5200;
export const PANDAN_PORTION_ML = 120;
export const PANDAN_CUP_ML = 300;
export const PANDAN_SPOUT = { x: -104, y: -97 };
export const PANDAN_FILTER_KETTLE_SCALE = 1.6;
// Keep the machine anchors, receiving cup and foreground tray on one artboard.
export const PANDAN_JUICE_LAYOUT = {
  machine: { x: 100, y: 105, scale: 0.9 },
  spout: { x: 264.7, y: 996 },
  cup: { x: 264.7, rimY: 1040, scale: 1.22 / 2.1 },
  tray: { x: 350, y: 1355, scale: 2.15 },
  // The illustrated dish's inner center sits below its SVG origin.
  leaves: { x: 350, y: 1400 },
  hopper: { x: 526.6, y: 771 },
} as const;
export const PANDAN_LAYOUT = [
  // Keep the leaf tuft seated in the rear plant and the drop zone inside the foreground basket.
  { start: { x: 280, y: 1175 }, target: { x: 577.5, y: 1450 }, radius: { x: 150, y: 110 } },
  {
    start: PANDAN_JUICE_LAYOUT.leaves,
    target: PANDAN_JUICE_LAYOUT.hopper,
    radius: { x: 110, y: 85 },
  },
  { start: { x: 640, y: 1210 }, target: { x: 548.4, y: 1165.2 }, radius: { x: 40, y: 45 } },
  // Palm and attached fruit share the foreground scale; the smaller basket sits farther back.
  { start: { x: 318, y: 850 }, target: { x: 530, y: 1400 }, radius: { x: 110, y: 75 } },
  { start: { x: 430, y: 1230 }, target: { x: 430, y: 1230 }, radius: { x: 140, y: 140 } },
  { start: PANDAN_JUICE_LAYOUT.leaves, target: PANDAN_JUICE_LAYOUT.hopper, radius: { x: 110, y: 85 } },
  { start: { x: 660, y: 1270 }, target: { x: 470, y: 1137 }, radius: { x: 55, y: 65 } },
] as const;
export const pandanHit = (point: PandanPoint, index: number) => {
  const { target, radius } = PANDAN_LAYOUT[index];
  return ((point.x - target.x) / radius.x) ** 2 + ((point.y - target.y) / radius.y) ** 2 <= 1;
};
