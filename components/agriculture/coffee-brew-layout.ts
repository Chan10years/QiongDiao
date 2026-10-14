import type { OriginGestureLayout } from "./use-origin-gesture";

// Keep the resting objects, pour gesture and both streams on the same artboard.
export const COFFEE_BREW_TRANSFORM = "translate(55 -65) scale(.9)";
export const COFFEE_BREW_SURFACE = { x: 325, y: 925 };
export const COFFEE_KETTLE_SCALE = 2.45;
export const COFFEE_KETTLE_SPOUT = { x: -77 * COFFEE_KETTLE_SCALE, y: -72 * COFFEE_KETTLE_SCALE };
export const COFFEE_POUR_LAYOUT: OriginGestureLayout = {
  start: { x: 625, y: 1270 },
  target: {
    x: COFFEE_BREW_SURFACE.x - COFFEE_KETTLE_SPOUT.x,
    y: COFFEE_BREW_SURFACE.y - 80 - COFFEE_KETTLE_SPOUT.y,
  },
  radius: { x: 58, y: 55 },
  phaseDelay: 500,
  pour: { spout: COFFEE_KETTLE_SPOUT, surface: COFFEE_BREW_SURFACE },
};
