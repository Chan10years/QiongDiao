"use client";

import { useTapHintIdle } from "./farm-tap-hint";

/** A non-interactive overlay: the object beneath remains the only hit target. */
export function FarmTapGuide({
  x = 0,
  y = 0,
  visible,
  label = "点击",
  dismissed = false,
}: {
  x?: number;
  y?: number;
  visible: boolean;
  label?: string;
  /** Set once the visitor has proven they know this cue, so it never returns. */
  dismissed?: boolean;
}) {
  const waiting = useTapHintIdle(visible && !dismissed);
  return (
    <g
      className="farm-tap-guide"
      data-visible={waiting}
      transform={`translate(${x} ${y})`}
      pointerEvents="none"
      aria-hidden="true"
    >
      <g className="farm-tap-guide-body">
        <g className="farm-tap-guide-pulse">
          <circle r={34} />
        </g>
        <circle className="farm-tap-guide-ring" r={34} />
        <path
          className="farm-tap-guide-hand"
          d="M-9 37V-5a7 7 0 0 1 14 0v21l5-4a6 6 0 0 1 9 3l4-2a6 6 0 0 1 8 4l3 16q1 12-9 21H3L-14 35q-5-7 1-11l4 4"
        />
        {label && (
          <text x={10} y={85} textAnchor="middle">
            {label}
          </text>
        )}
      </g>
    </g>
  );
}
