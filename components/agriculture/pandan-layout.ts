export type PandanPoint = { x: number; y: number };
export const PANDAN_PORTION_ML = 120;
export const PANDAN_CUP_ML = 300;
export const PANDAN_SPOUT = { x: -104, y: -97 };
export const PANDAN_LAYOUT = [
  { start: { x: 340, y: 1070 }, target: { x: 650, y: 1370 }, radius: { x: 120, y: 100 } },
  { start: { x: 235, y: 1400 }, target: { x: 472, y: 905 }, radius: { x: 110, y: 85 } },
  { start: { x: 660, y: 1300 }, target: { x: 470, y: 1177 }, radius: { x: 55, y: 65 } },
  { start: { x: 350, y: 1010 }, target: { x: 650, y: 1370 }, radius: { x: 120, y: 100 } },
  { start: { x: 430, y: 1230 }, target: { x: 430, y: 1230 }, radius: { x: 140, y: 140 } },
  { start: { x: 235, y: 1400 }, target: { x: 472, y: 905 }, radius: { x: 110, y: 85 } },
  { start: { x: 660, y: 1270 }, target: { x: 470, y: 1137 }, radius: { x: 55, y: 65 } },
] as const;
export const pandanHit = (point: PandanPoint, index: number) => {
  const { target, radius } = PANDAN_LAYOUT[index];
  return ((point.x - target.x) / radius.x) ** 2 + ((point.y - target.y) / radius.y) ** 2 <= 1;
};
