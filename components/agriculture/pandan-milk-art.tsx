import { MaterialDish } from "./origin-art";
import { LycheeJuicer } from "./lychee-juice-art";
import { PandanSprite } from "./pandan-art";
import { PANDAN_LAYOUT } from "./pandan-layout";

// Shared by the transition preview and interactive scene to prevent a handoff jump.
export function PandanMilkMachine() {
  return <g transform="translate(70 260) scale(.85)" data-layer="pandan-milk-machine"><LycheeJuicer /></g>;
}
export function PandanMilkDish() {
  return <><MaterialDish><PandanSprite name="flesh" x={-120} y={-100} width={240} height={140} /></MaterialDish><MaterialDish front /></>;
}
export function PandanMilkArrival() {
  const { x, y } = PANDAN_LAYOUT[5].start;
  return <g className="pandan-milk-arrival" pointerEvents="none" data-testid="pandan-milk-arrival">
    <PandanMilkMachine />
    <g transform={`translate(${x} ${y})`}><PandanMilkDish /></g>
  </g>;
}
