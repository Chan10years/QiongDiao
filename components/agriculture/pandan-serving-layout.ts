type Point = { x: number; y: number };

export const PANDAN_SERVING_REST = { x: 245, y: 1200 };
export const PANDAN_SERVING_POUR = { x: 440, y: 1090 };
export const PANDAN_GLASS_RIM = { x: 574, y: 1210 };

// Include the visible mouth, and the space directly above it where a jug
// would naturally be held. Allow grabbing either its body or its handle.
export function pandanJugOverGlass(jug: Point) {
  const x = (jug.x - PANDAN_GLASS_RIM.x) / 180;
  const y = (jug.y - (PANDAN_GLASS_RIM.y - 55)) / 200;
  return x * x + y * y <= 1;
}

export function pandanServingSurface(amount: number) {
  return { x: PANDAN_GLASS_RIM.x, y: 1415 - Math.max(0, Math.min(1, amount)) * 180 };
}
