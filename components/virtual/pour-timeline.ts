import { portionAmount, preparationPortions, type Portion } from "@/src/domain/virtual/model";

export const POUR_STEP_MS = 3000;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
// Zero velocity and acceleration at both ends avoid a snap when the head stops/retracts.
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export function pourFrame(portions: Portion[], initial: Portion[], elapsed: number) {
  const base = new Map(initial.map((p) => [p.materialId, portionAmount(p)]));
  const steps = preparationPortions(portions).filter(
    (p) => portionAmount(p) > (base.get(p.materialId) ?? 0),
  );
  const index = Math.min(Math.floor(elapsed / POUR_STEP_MS), steps.length);
  const time = elapsed % POUR_STEP_MS;
  const done = index === steps.length;
  const phase = done
    ? "done"
    : time < 500
      ? "descending"
      : time < 2250
        ? "pouring"
        : time < 2550
          ? "settling"
          : "ascending";
  const fraction = done ? 1 : smooth((time - 500) / 1750);
  const flow = phase === "pouring" ? smooth((time - 500) / 180) * smooth((2250 - time) / 180) : 0;
  const surfaceEnergy =
    phase === "pouring"
      ? smooth((time - 500) / 200)
      : phase === "settling"
        ? 1 - smooth((time - 2250) / 300)
        : 0;
  const extension = done
    ? 0
    : time < 500
      ? smooth(time / 500)
      : time < 2550
        ? 1
        : 1 - smooth((time - 2550) / 450);
  const visible = portions.map((p) => {
    const order = steps.findIndex((step) => step.materialId === p.materialId);
    const start = base.get(p.materialId) ?? 0;
    return {
      ...p,
      amountMl:
        order < 0 || order < index
          ? portionAmount(p)
          : order === index
            ? start + (portionAmount(p) - start) * fraction
            : start,
    };
  });
  return {
    done,
    phase,
    extension,
    fraction,
    flow,
    surfaceEnergy,
    active: steps[index],
    visible,
    elapsed,
  };
}
