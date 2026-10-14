export const ICE_WATER_REST = { x: 205, y: 1170 };
export const ICE_WATER_POUR = { x: 710, y: 815 };
export const ICE_WATER_SPOUT = { x: -104, y: -94 };
export const ICE_WATER_POUR_EDGE = { x: -64, y: -89 };
type Point = { x: number; y: number };
export const ICE_WATER_INTERIOR: readonly Point[] = [
  { x: -64, y: -89 },
  { x: 62, y: -89 },
  { x: 64, y: 75 },
  { x: 44, y: 101 },
  { x: -44, y: 101 },
  { x: -66, y: 75 },
];
function area(points: readonly Point[]) {
  return (
    Math.abs(
      points.reduce((sum, p, i) => {
        const q = points[(i + 1) % points.length];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    ) / 2
  );
}
function rotateVessel(interior: readonly Point[], tilt: number) {
  const a = (tilt * Math.PI) / 180;
  return interior.map((p) => ({
    x: p.x * Math.cos(a) - p.y * Math.sin(a),
    y: p.x * Math.sin(a) + p.y * Math.cos(a),
  }));
}
function areaBelow(points: readonly Point[], surface: number) {
  const clipped: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      q = points[(i + 1) % points.length],
      pWet = p.y >= surface,
      qWet = q.y >= surface;
    if (pWet) clipped.push(p);
    if (pWet !== qWet)
      clipped.push({ x: p.x + ((surface - p.y) * (q.x - p.x)) / (q.y - p.y), y: surface });
  }
  return clipped.length >= 3 ? area(clipped) : 0;
}
/** Find a horizontal surface that contains the requested amount, at any pitcher angle. */
export function iceWaterSurface(fill: number, tilt: number) {
  return vesselSurface(ICE_WATER_INTERIOR, fill, tilt);
}
export function vesselSurface(interior: readonly Point[], fill: number, tilt: number) {
  const points = rotateVessel(interior, tilt),
    target = area(interior) * Math.max(0, Math.min(1, fill));
  let low = Math.min(...points.map((p) => p.y)),
    high = Math.max(...points.map((p) => p.y));
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (areaBelow(points, mid) > target) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}
export function iceWaterFill(progress: number) {
  return 0.84 - 0.7 * Math.max(0, Math.min(1, progress));
}
export function iceWaterTilt(progress: number) {
  return vesselPourTilt(ICE_WATER_INTERIOR, ICE_WATER_POUR_EDGE, iceWaterFill(progress));
}
export function vesselPourTilt(
  interior: readonly Point[],
  spout: Point,
  fill: number,
  direction: 1 | -1 = -1,
) {
  const target = Math.max(0, Math.min(1, fill)) * area(interior);
  let low = 0,
    high = 115;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2,
      points = rotateVessel(interior, direction * mid),
      lip = rotateVessel([spout], direction * mid)[0];
    if (areaBelow(points, lip.y) > target) low = mid;
    else high = mid;
  }
  return (direction * (low + high)) / 2;
}
export function iceWaterSpout(position: { x: number; y: number }, tilt: number) {
  const a = (tilt * Math.PI) / 180;
  return {
    x: position.x + ICE_WATER_SPOUT.x * Math.cos(a) - ICE_WATER_SPOUT.y * Math.sin(a),
    y: position.y + ICE_WATER_SPOUT.x * Math.sin(a) + ICE_WATER_SPOUT.y * Math.cos(a),
  };
}
export function iceWaterAligned(position: { x: number; y: number }, progress: number) {
  const tip = iceWaterSpout(position, iceWaterTilt(progress));
  const lowest = iceWaterSpout(position, iceWaterTilt(1));
  return tip.x >= 505 && tip.x <= 645 && tip.y >= 690 && tip.y <= 875 && lowest.y <= 875;
}
