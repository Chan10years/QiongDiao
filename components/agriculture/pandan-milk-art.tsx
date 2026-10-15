import { MaterialDish } from "./origin-art";
import { LycheeJuicer } from "./lychee-juice-art";
import { PandanSprite, PandanCup } from "./pandan-art";
import { PANDAN_JUICE_LAYOUT } from "./pandan-layout";

// Shared by the transition preview and interactive scene to prevent a handoff jump.
export function PandanMilkMachine() {
  const { machine } = PANDAN_JUICE_LAYOUT;
  return <g transform={`translate(${machine.x} ${machine.y}) scale(${machine.scale})`} data-layer="pandan-milk-machine"><LycheeJuicer /></g>;
}
export function PandanMilkDish() {
  const { tray, leaves } = PANDAN_JUICE_LAYOUT;
  return <><g transform={`translate(${tray.x} ${tray.y}) scale(${tray.scale})`}><MaterialDish /></g><PandanSprite name="flesh" x={leaves.x - 155} y={leaves.y - 120} width={310} height={210} /></>;
}
export function PandanMilkArrival() {
  const { cup } = PANDAN_JUICE_LAYOUT;
  return <g className="pandan-milk-arrival" pointerEvents="none" data-testid="pandan-milk-arrival">
    <PandanMilkMachine />
    <g transform={`translate(${cup.x - 365 * cup.scale} ${cup.rimY - 1190 * cup.scale}) scale(${cup.scale})`}><PandanCup ml={0} /></g>
    <PandanMilkDish />
  </g>;
}
