import type { Point } from "./use-origin-gesture";

/** A release over the mouth keeps its screen position, then falls onto the basin floor. */
export function coffeeSeedDeposit(release: Point, index: number) {
  const from = { x: (release.x - 650) / 1.1, y: (release.y - 1300) / 1.1 };
  const to = {
    x: Math.max(-72, Math.min(72, from.x)) + (index % 2 ? -6 : 3),
    y: Math.max(-18 + (index % 3) * 7, Math.min(10, from.y + 8)),
  };
  return { from, to };
}
