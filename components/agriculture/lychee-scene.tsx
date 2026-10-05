import { OriginCup } from "./origin-art";
import {
  LycheeJuicer,
  LycheeJuiceBowl,
  LycheeJuiceFlesh,
  LYCHEE_JUICE_SPOUT,
  LYCHEE_JUICE_LAYOUT,
  LYCHEE_JUICE_BOWL_SCALE,
  LYCHEE_JUICE_CUP,
} from "./lychee-juice-art";
import { LycheeHarvestScene } from "./lychee-harvest-scene";
import { LycheePeelSetting, LycheeWorktable } from "./lychee-peel-scene";
import type { OriginGesture } from "./use-origin-gesture";

export function LycheeScene({
  index,
  completed,
  gesture: g,
}: {
  index: number;
  completed: boolean;
  gesture: OriginGesture;
}) {
  if (index === 0) return <LycheeHarvestScene gesture={g} />;
  if (index === 1) return <LycheePeelSetting gesture={g} />;
  const cup = LYCHEE_JUICE_CUP;
  const processing = g.accepted && g.phase < 1 && !completed;
  const bowl =
    !g.accepted && !completed ? (
      <g className="lychee-juice-dish-entry" data-layer="juice-dish-entry">
        <g
          role="button"
          aria-label="倾倒去核果肉"
          aria-describedby="origin-key-help"
          tabIndex={0}
          className="origin-object"
          transform={`translate(${g.position.x} ${g.position.y}) scale(${LYCHEE_JUICE_BOWL_SCALE})`}
          {...g.handlers}
        >
          <ellipse rx={110} ry={75} fill="transparent" />
          {!g.holding && (
            <ellipse cy={68} rx={95} ry={12} fill="#814516" opacity={0.18} pointerEvents="none" />
          )}
          <LycheeJuiceBowl />
          <LycheeJuiceFlesh />
          <LycheeJuiceBowl front />
        </g>
      </g>
    ) : null;
  return (
    <>
      {/* Keep the exact same table and scenery across peeling and juicing; only props enter. */}
      <LycheeWorktable />
      <g className="lychee-juice-enter-right" data-layer="juice-machine-entry">
        <ellipse cx={509} cy={1217} rx={152} ry={22} fill="#814516" opacity={0.18} />
        <LycheeJuicer />
      </g>
      <g className="lychee-juice-enter-left" data-layer="juice-cup-entry">
        <ellipse cx={183} cy={1249} rx={87} ry={15} fill="#814516" opacity={0.18} />
        <g transform={`translate(${cup.x} ${cup.y}) scale(${cup.scale})`}>
          <OriginCup
            fill={completed ? 1 : g.phase < 1 ? 0 : g.phase === 1 ? 0.45 : 1}
            streamFrom={
              g.phase >= 1 && !completed
                ? {
                    x: (LYCHEE_JUICE_SPOUT.x - cup.x) / cup.scale,
                    y: (LYCHEE_JUICE_SPOUT.y - cup.y) / cup.scale,
                  }
                : undefined
            }
          />
        </g>
      </g>
      {/* Keep the draggable node mounted so pointer capture survives the lift. */}
      {bowl}
      {processing && (
        <>
          <g transform="translate(287 625) rotate(35) scale(1.55)">
            <LycheeJuiceBowl />
          </g>
          <g
            transform={`translate(${LYCHEE_JUICE_LAYOUT.target.x} ${LYCHEE_JUICE_LAYOUT.target.y}) scale(.8)`}
          >
            <g className="origin-crushing">
              <LycheeJuiceFlesh />
            </g>
          </g>
          <LycheeJuicer front />
        </>
      )}
    </>
  );
}
