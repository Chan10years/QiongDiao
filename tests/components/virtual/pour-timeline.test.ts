import { describe, expect, it } from "vitest";
import { pourFrame, POUR_STEP_MS } from "@/components/virtual/pour-timeline";

const portions = [
  { materialId: "a", amountMl: 120 },
  { materialId: "b", amountMl: 80 },
  { materialId: "zero", amountMl: 0 },
];
describe("ingredient injection timeline", () => {
  it("eases into docking and retraction with continuous flow and a settling surface", () => {
    const beforeDock = pourFrame(portions, [], 499);
    expect(1 - beforeDock.extension).toBeLessThan(0.00001);
    expect(1 - pourFrame(portions, [], 2551).extension).toBeLessThan(0.00001);
    expect(pourFrame(portions, [], 500).flow).toBe(0);
    expect(pourFrame(portions, [], 680).flow).toBe(1);
    expect(pourFrame(portions, [], 2249).flow).toBeLessThan(0.00001);
    expect(pourFrame(portions, [], 2250).surfaceEnergy).toBe(1);
    expect(pourFrame(portions, [], 2400).surfaceEnergy).toBeCloseTo(0.5);
    expect(pourFrame(portions, [], 2550).surfaceEnergy).toBe(0);
  });
  it("descends before pouring, then settles before retracting", () => {
    expect(pourFrame(portions, [], 250).phase).toBe("descending");
    expect(pourFrame(portions, [], 250).visible[0].amountMl).toBe(0);
    expect(pourFrame(portions, [], 1375).visible[0].amountMl).toBe(60);
    expect(pourFrame(portions, [], 2300).phase).toBe("settling");
    expect(pourFrame(portions, [], 2800).phase).toBe("ascending");
  });
  it("pours every nonzero ingredient and finishes at the exact total", () => {
    expect(pourFrame(portions, [], POUR_STEP_MS).active?.materialId).toBe("b");
    const end = pourFrame(portions, [], 2 * POUR_STEP_MS);
    expect(end.done).toBe(true);
    expect(end.visible).toEqual(portions);
  });
  it("keeps previously confirmed liquid and only injects the new portion", () => {
    const initial = [{ materialId: "a", amountMl: 120 }];
    const mid = pourFrame(portions, initial, 1375);
    expect(mid.active?.materialId).toBe("b");
    expect(mid.visible.map((p) => p.amountMl)).toEqual([120, 40, 0]);
    expect(pourFrame(portions, initial, POUR_STEP_MS).done).toBe(true);
  });
  it("has no phantom injection for zero or already poured volumes", () => {
    expect(pourFrame([], [], 0).done).toBe(true);
    expect(pourFrame(portions, portions, 0).done).toBe(true);
  });
});
