type Point = { x: number; y: number };

export const PANDAN_JUICE_REST = { x: 220, y: 1170 };
export const PANDAN_JUICE_POUR = { x: 420, y: 1080 };
export const PANDAN_POT_SURFACE = { x: 555, y: 1278 };
export const PANDAN_JUICE_TILT = 58;

// Accept the jug over the visible opening or lifted just above it. The body
// and handle have different grab offsets, so the receiver includes their reach.
export function pandanJuiceOverPot(jug: Point) {
  const x = (jug.x - PANDAN_POT_SURFACE.x) / 225;
  const y = (jug.y - (PANDAN_POT_SURFACE.y - 110)) / 230;
  return x * x + y * y <= 1;
}

export function pandanJuiceSpout(jug: Point, tilt: number) {
  const radians = (tilt * Math.PI) / 180;
  return {
    x: jug.x + 80 * Math.cos(radians) + 108 * Math.sin(radians),
    y: jug.y + 80 * Math.sin(radians) - 108 * Math.cos(radians),
  };
}
