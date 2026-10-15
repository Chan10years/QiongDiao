import { useEffect, useId, useState } from "react";
import { MaterialDish } from "./origin-art";
import { LycheeJuicer } from "./lychee-juice-art";
import { PandanCup, PandanSprite } from "./pandan-art";
import type { PandanGesture } from "./use-pandan-gesture";

import { PANDAN_JUICE_MS, PANDAN_JUICE_LAYOUT } from "./pandan-layout";

function ChoppedLeaves() {
  return <PandanSprite name="chopped-leaves" x={-195} y={-120} width={390} height={260} />;
}

export function PandanJuiceScene({
  gesture: g,
  action,
  coconut = false,
  completed = false,
}: {
  gesture: PandanGesture;
  action: string;
  coconut?: boolean;
  completed?: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);
  const clip = useId();
  useEffect(() => {
    if (!g.accepted || completed) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      setElapsed(Math.min(now - start, PANDAN_JUICE_MS));
      if (now - start < PANDAN_JUICE_MS) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [g.accepted, completed]);
  // The same clock drives the outlet and cup level, matching the lychee juice sequence.
  const progress = completed ? 1 : Math.max(0, Math.min(1, (elapsed - 1100) / 2800));
  const flowing = !completed && elapsed >= 1100 && elapsed < 4200;
  const opacity = Math.max(0, Math.min(1, (elapsed - 1100) / 160, (4200 - elapsed) / 300));
  const { machine, spout, cup, tray, hopper } = PANDAN_JUICE_LAYOUT;
  const machineTransform = `translate(${machine.x} ${machine.y}) scale(${machine.scale})`;
  return (
    <g
      className={`pandan-juice-scene${g.accepted ? " is-juicing" : ""}${coconut ? " pandan-milk-scene" : ""}`}
      data-testid="pandan-juice-scene"
      data-progress={progress.toFixed(3)}
    >
      <g className="pandan-juice-equipment-entry">
        <g transform={machineTransform} data-layer={coconut ? "pandan-milk-machine" : "pandan-juice-machine"}>
          <LycheeJuicer />
        </g>
        <g
          transform={`translate(${cup.x - 365 * cup.scale} ${cup.rimY - 1190 * cup.scale}) scale(${cup.scale})`}
          data-layer="pandan-juice-cup"
        >
          <PandanCup ml={progress * 240} coconutMl={coconut ? progress * 240 : 0} pouring={flowing} />
        </g>
        {flowing && (
          <path
            data-layer="pandan-juice-stream"
            d={`M${spout.x - 3} ${spout.y}h6l-1 ${cup.rimY - spout.y + 3}h-4Z`}
            fill={coconut ? "#fff6df" : "#90bb61"}
            opacity={opacity}
          />
        )}
        {g.accepted && (
          <g transform={machineTransform}>
            <LycheeJuicer spoutFront />
          </g>
        )}
        {/* Keep the hopper overlay and fed leaves on the machine exit layer. */}
        {g.accepted && (
          <>
            <defs>
              <clipPath id={clip}>
                <rect width={862} height={hopper.y + 2} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`} pointerEvents="none">
              <g transform={`translate(${hopper.x} ${hopper.y}) scale(.8)`}>
                <g className="pandan-leaves-feed">
                  {coconut ? <PandanSprite name="flesh" x={-155} y={-155} width={310} height={210} /> : <ChoppedLeaves />}
                </g>
              </g>
            </g>
            <g transform={machineTransform}>
              <LycheeJuicer front />
            </g>
          </>
        )}
      </g>
      <g className={g.accepted && !coconut ? "pandan-empty-tray-exit" : "pandan-juice-tray-entry"}>
        <g
          transform={`translate(${tray.x} ${tray.y}) scale(${tray.scale})`}
          data-layer="pandan-juice-tray"
        >
          <MaterialDish />
        </g>
      </g>
      {!g.accepted && (
        <g className="pandan-juice-tray-entry">
          <g
            className="pandan-object"
            transform={`translate(${g.position.x} ${g.position.y})`}
            role="button"
            tabIndex={0}
            aria-label={action}
            aria-describedby="pandan-key-help"
            data-testid="pandan-object"
            {...g.handlers}
          >
            <rect x={-180} y={-100} width={360} height={220} fill="transparent" />
            {coconut ? <PandanSprite name="flesh" x={-155} y={-120} width={310} height={210} /> : <ChoppedLeaves />}
          </g>
        </g>
      )}

    </g>
  );
}
