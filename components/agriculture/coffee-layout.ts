export type CoffeePoint = { x: number; y: number };
export type CoffeeSceneIndex = 0 | 1 | 2;

// Artwork anchors and hit areas use the same 862 × 1824 coordinate system.
export const COFFEE_LAYOUT = {
  harvest: { start: { x: 364, y: 978 }, target: { x: 430, y: 1380 }, radius: { x: 255, y: 110 } },
  roast: { start: { x: 230, y: 1425 }, target: { x: 600, y: 985 }, radius: { x: 110, y: 65 } },
  pour: { start: { x: 650, y: 1450 }, target: { x: 462, y: 1171 } },
  // Same kettle and lip calibration as tea, scaled to this scene's table.
  kettle: {
    x: -178.5,
    y: -378,
    width: 357,
    height: 483,
    spout: { x: -161.7, y: -151.2 },
    angle: -14,
  },
  filter: { x: 300, y: 1140, rx: 98, ry: 31 },
} as const;

// Only core-action feedback is timed; omitted processing is explained by the bird.
export const COFFEE_TIMELINES = [
  [{ id: "collect", label: "采收入篮", ms: 1500 }],
  [
    { id: "load", label: "生豆入炉", ms: 1000 },
    { id: "roast", label: "烘焙", ms: 1600 },
  ],
  [{ id: "settle", label: "过滤出杯", ms: 800 }],
] as const;

export function coffeeStart(index: CoffeeSceneIndex): CoffeePoint {
  return index === 0
    ? COFFEE_LAYOUT.harvest.start
    : index === 1
      ? COFFEE_LAYOUT.roast.start
      : COFFEE_LAYOUT.pour.start;
}

export function coffeeDropInside(index: 0 | 1, point: CoffeePoint) {
  const { target, radius } = index === 0 ? COFFEE_LAYOUT.harvest : COFFEE_LAYOUT.roast;
  return ((point.x - target.x) / radius.x) ** 2 + ((point.y - target.y) / radius.y) ** 2 <= 1;
}

export function coffeeSpout(position: CoffeePoint): CoffeePoint {
  // The kettle rotates around its lip, so the stream never separates from the artwork.
  return {
    x: position.x + COFFEE_LAYOUT.kettle.spout.x,
    y: position.y + COFFEE_LAYOUT.kettle.spout.y,
  };
}

export function coffeeCanPour(position: CoffeePoint) {
  const lip = coffeeSpout(position);
  const filter = COFFEE_LAYOUT.filter;
  return Math.abs(lip.x - filter.x) <= 72 && lip.y >= filter.y - 260 && lip.y <= filter.y - 55;
}
