import { describe, expect, it } from "vitest";
import { coffeeSeedDeposit } from "../../../components/agriculture/coffee-seed-deposit";

describe("coffee seed release", () => {
  it("starts at the actual release position and lands inside the basin without jumping upward", () => {
    for (const release of [
      { x: 650, y: 1265 },
      { x: 570, y: 1250 },
      { x: 730, y: 1250 },
      { x: 650, y: 1310 },
    ]) {
      for (let index = 0; index < 3; index++) {
        const { from, to } = coffeeSeedDeposit(release, index);
        expect(from.x * 1.1 + 650).toBeCloseTo(release.x);
        expect(from.y * 1.1 + 1300).toBeCloseTo(release.y);
        expect(to.y).toBeGreaterThanOrEqual(from.y);
        expect(Math.abs(to.x)).toBeLessThan(80);
        expect(to.y).toBeLessThanOrEqual(10);
      }
    }
  });
});
