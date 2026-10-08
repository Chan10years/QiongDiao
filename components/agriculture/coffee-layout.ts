export type CoffeePoint = { x: number; y: number };
export type CoffeeSceneIndex = 0 | 1 | 2;

// Artwork anchors and hit areas use the same 862 × 1824 coordinate system.
export const COFFEE_LAYOUT = {
  harvest: { start: { x: 364, y: 978 }, target: { x: 430, y: 1380 }, radius: { x: 255, y: 110 } },
  roast: { start: { x: 230, y: 1425 }, target: { x: 600, y: 985 }, radius: { x: 110, y: 65 } },
  pour: { start: { x: 585, y: 1280 }, target: { x: 548, y: 1185 } },
  kettle: { x: -270, y: -250, width: 510, height: 337, spout: { x: -248, y: -219 }, angle: -14 },
  filter: { x: 300, y: 1140, rx: 98, ry: 31, outletY: 1320 },
  cup: { x: 160, y: 1295, width: 300, height: 245, bottom: 1510, full: 1395 },
} as const;

export const COFFEE_TIMELINES = [
  [
    { id: "collect", label: "采收入篮", ms: 1500 },
    { id: "sort", label: "分拣鲜果", ms: 1300 },
    { id: "pulp", label: "去果皮", ms: 1200 },
    { id: "wash", label: "脱胶清洗", ms: 1100 },
    { id: "dry", label: "摊晒干燥", ms: 1100 },
    { id: "hull", label: "脱壳成生豆", ms: 1100 },
    { id: "ready", label: "生豆备好", ms: 1000 },
  ],
  [
    { id: "load", label: "生豆入炉", ms: 1000 },
    { id: "roast", label: "烘焙", ms: 1600 },
    { id: "cool", label: "冷却", ms: 1300 },
    { id: "grind", label: "研磨", ms: 1700 },
    { id: "grounds", label: "咖啡粉入滤杯", ms: 1300 },
    { id: "ready", label: "准备冲泡", ms: 700 },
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
