import { useEffect, useId, useState } from "react";
import { OriginCup } from "./origin-art";
import {
  LycheeJuicer,
  LycheeJuiceBowl,
  LycheeJuiceFlesh,
  LYCHEE_JUICE_SPOUT,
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
  return <LycheeJuiceScene completed={completed} gesture={g} />;
}

function LycheeJuiceScene({
  completed,
  gesture: g,
}: {
  completed: boolean;
  gesture: OriginGesture;
}) {
  const [elapsed, setElapsed] = useState(0);
  const feedChannel = useId();
  useEffect(() => {
    if (!g.accepted || completed) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      setElapsed(Math.min(now - start, 4250));
      if (now - start < 4250) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [g.accepted, completed]);
  // One clock drives both the stream and liquid level, avoiding phase-sized jumps.
  const progress = Math.max(0, Math.min(1, (elapsed - 1100) / 2800));
  const streamOpacity = Math.max(0, Math.min(1, (elapsed - 1100) / 160, (4200 - elapsed) / 300));
  const cup = LYCHEE_JUICE_CUP;
  const processing = g.accepted && !completed;
  return (
    <>
      {/* Keep the exact same table and scenery across peeling and juicing; only props enter. */}
      <LycheeWorktable />
      <defs>
        {/* Hide the swallowed portion immediately below the front rim's horizontal edge. */}
        <clipPath id={feedChannel}>
          <rect x={0} y={0} width={862} height={742} />
        </clipPath>
      </defs>
      <g className="lychee-juice-enter-right" data-layer="juice-machine-entry">
        <ellipse cx={509} cy={1217} rx={152} ry={22} fill="#814516" opacity={0.18} />
        <LycheeJuicer />
      </g>
      <g className="lychee-juice-enter-left" data-layer="juice-cup-entry">
        <ellipse cx={183} cy={1249} rx={87} ry={15} fill="#814516" opacity={0.18} />
        <g transform={`translate(${cup.x} ${cup.y}) scale(${cup.scale})`}>
          <OriginCup
            fill={completed ? 1 : progress}
            streamOpacity={streamOpacity}
            streamFrom={
              elapsed >= 1100 && elapsed < 4200 && !completed
                ? {
                    x: (LYCHEE_JUICE_SPOUT.x - cup.x) / cup.scale,
                    y: (LYCHEE_JUICE_SPOUT.y - cup.y) / cup.scale,
                  }
                : undefined
            }
          />
        </g>
      </g>
      {/* Cover the stream's rounded start with the actual nozzle rim, not a painted patch. */}
      {processing && <LycheeJuicer spoutFront />}
      {!completed && (
        <>
          <g
            className={processing ? "lychee-empty-bowl-exit" : "lychee-juice-dish-entry"}
            data-layer="juice-dish-entry"
            pointerEvents="none"
          >
            <g transform="translate(400 1430) scale(1.55)">
              <ellipse cy={68} rx={95} ry={12} fill="#814516" opacity={0.18} />
              <LycheeJuiceBowl />
            </g>
          </g>
          {/* Only the flesh moves; keep this hit target mounted throughout pointer capture. */}
          {!g.accepted && (
            <g
              role="button"
              aria-label="拖动荔枝果肉到榨汁机"
              aria-describedby="origin-key-help"
              tabIndex={0}
              className="origin-object"
              transform={`translate(${g.position.x} ${g.position.y}) scale(${LYCHEE_JUICE_BOWL_SCALE})`}
              {...g.handlers}
            >
              <ellipse cx={0} cy={-24} rx={79} ry={45} fill="transparent" />
              <LycheeJuiceFlesh />
            </g>
          )}
          {processing && (
            <g clipPath={`url(#${feedChannel})`} pointerEvents="none">
              <g transform="translate(474 740) scale(1.55)">
                <g className="lychee-fruit-feed">
                  <LycheeJuiceFlesh />
                </g>
              </g>
            </g>
          )}
          {/* Front walls cover the fruit only as it passes into each container. */}
          {/* Free dragging stays in front; occlusion starts only after an accepted drop. */}
          {processing && <LycheeJuicer front />}
          <g className={processing ? "lychee-empty-bowl-exit" : undefined} pointerEvents="none">
            <g transform="translate(400 1430) scale(1.55)">
              <LycheeJuiceBowl front />
            </g>
          </g>
        </>
      )}
    </>
  );
}
