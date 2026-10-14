import { describe, expect, it } from "vitest";
import {
  ICE_WATER_INTERIOR,
  ICE_WATER_POUR_EDGE,
  vesselPourTilt,
  vesselSurface,
} from "../../../components/agriculture/pandan-water-layout";
import {
  FILM_JAR_INTERIOR,
  FILM_JAR_POUR_EDGE,
  FILM_BOWL_INTERIOR,
  FILM_POT_INTERIOR,
} from "../../../components/agriculture/pandan-film-art";

describe("liquid meets the real opening throughout a pour", () => {
  for (const [name, interior, lip, direction, max] of [
    ["pitcher", ICE_WATER_INTERIOR, ICE_WATER_POUR_EDGE, -1, 0.84],
    ["blender", FILM_JAR_INTERIOR, FILM_JAR_POUR_EDGE, -1, 0.76],
    ["bowl", FILM_BOWL_INTERIOR, { x: -164, y: 0 }, -1, 0.48],
    ["pot", FILM_POT_INTERIOR, { x: 171, y: 0 }, 1, 0.48],
  ] as const) {
    it(name, () => {
      for (const fraction of [1, 0.7, 0.3, 0.05, 0.01]) {
        const fill = max * fraction;
        const tilt = vesselPourTilt(interior, lip, fill, direction),
          a = (tilt * Math.PI) / 180;
        const mouthY = lip.x * Math.sin(a) + lip.y * Math.cos(a);
        expect(Math.abs(vesselSurface(interior, fill, tilt) - mouthY)).toBeLessThan(0.005);
      }
    });
  }
});
