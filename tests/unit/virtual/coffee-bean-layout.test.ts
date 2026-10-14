import { describe, expect, it } from "vitest";
import {
  COFFEE_BASIN_OPENING,
  COFFEE_FLOOR_BEANS,
  coffeeFloorBean,
} from "@/components/agriculture/coffee-bean-layout";

describe("coffee basin material bounds", () => {
  it("keeps the full rotated bean sprites inside the opening while washing and spreading", () => {
    const states = [
      { phase: "wash", progress: 0, toolX: 300, holding: true },
      { phase: "wash", progress: 0.5, toolX: 430, holding: true },
      { phase: "wash", progress: 1, toolX: 560, holding: true },
      ...[0, 0.25, 0.5, 0.75, 1].map((progress) => ({
        phase: "dry",
        progress,
        toolX: 560,
        holding: true,
      })),
      { phase: "hull", progress: 1, toolX: 430, holding: false },
    ];
    for (const state of states) {
      for (const bean of COFFEE_FLOOR_BEANS) {
        const p = coffeeFloorBean(bean, state.phase, state.progress, state.toolX, state.holding);
        const radians = (p.angle * Math.PI) / 180;
        // Project the full 30×26 sprite rectangle, including its transparent edge padding.
        for (const dx of [-15, 15])
          for (const dy of [-13, 13]) {
            const x = p.x + p.scale * (dx * Math.cos(radians) - dy * Math.sin(radians));
            const y =
              p.y + p.scale * (-3 + 0.58 * (dx * Math.sin(radians) + dy * Math.cos(radians)));
            const normalized =
              (x / COFFEE_BASIN_OPENING.rx) ** 2 +
              ((y - COFFEE_BASIN_OPENING.y) / COFFEE_BASIN_OPENING.ry) ** 2;
            expect(
              normalized,
              `${state.phase} bean ${bean.id}, progress ${state.progress}`,
            ).toBeLessThan(1);
          }
      }
    }
  });

  it("carries the washed pile into the start of drying without rearranging it", () => {
    for (const bean of COFFEE_FLOOR_BEANS) {
      expect(coffeeFloorBean(bean, "dry", 0, 430, false)).toEqual(
        coffeeFloorBean(bean, "wash", 1, 430, false),
      );
    }
  });
});
