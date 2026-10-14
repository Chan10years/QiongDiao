import { useId, type CSSProperties } from "react";
import { Board } from "./pandan-art";
import type { PandanAction } from "./use-pandan-action";
import type { PandanStep } from "@/src/domain/agriculture/pandan-flow";

export const PANDAN_CUT_PIVOT = { x: 535, y: 1260 };
export const PANDAN_CUT_STROKES = 6;
const cutX = -80,
  segmentLength = 26;

/** Each blade and its handle are one rigid arm; both rotate about the same rivet. */
function ScissorArm({ metal, back = false }: { metal: string; back?: boolean }) {
  return (
    <g transform={back ? "scale(1 -1)" : undefined}>
      <path
        d="M-132-2Q-109-12-73-12L-9-8Q6-11 12-1L0 8L-18 4Z"
        fill={`url(#${metal})`}
        stroke="#6b837a"
        strokeWidth={2.1}
        strokeLinejoin="round"
      />
      <path d="M-119-3L-20-3" fill="none" stroke="#f8faed" strokeWidth={2} strokeLinecap="round" />
      <path
        d="M1 0Q22 2 43 28"
        fill="none"
        stroke="#4a7e69"
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d="M31 37C30 4 96 2 98 35C101 70 31 76 31 37Z M44 38C44 57 83 56 84 37C83 19 45 18 44 38Z"
        fill="#4b8a70"
        fillRule="evenodd"
        stroke="#3f6e5c"
        strokeWidth={2.3}
      />
      <path
        d="M37 25Q48 9 76 16"
        fill="none"
        stroke="#a5c1a0"
        strokeWidth={3.4}
        strokeLinecap="round"
      />
    </g>
  );
}

export function PandanCutScene({ h, step }: { h: PandanAction; step: PandanStep }) {
  const metal = useId();
  const snips = Math.round(h.progress * PANDAN_CUT_STROKES);
  const remaining = (PANDAN_CUT_STROKES - snips) * segmentLength;
  const angle = h.snipping ? 0 : 18;
  return (
    <g data-testid="pandan-cutting" data-snips={snips} data-blades-closed={h.snipping}>
      <g transform="translate(420 1260)">
        <Board />
      </g>
      <g data-layer="pandan-cut-pieces" pointerEvents="none">
        {Array.from({ length: snips * 3 }, (_, i) => {
          const x = 338 + (i % 6) * 27 + Math.sin(i * 3) * 4,
            y = 1296 + Math.floor(i / 6) * 12 + Math.cos(i * 4) * 3;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g
                className="pandan-cut-chip"
                style={
                  {
                    "--chip-x": `${PANDAN_CUT_PIVOT.x + cutX - x}px`,
                    "--chip-y": `${PANDAN_CUT_PIVOT.y + ((i % 3) - 1) * 5 - y}px`,
                    "--chip-angle": `${Math.sin(i * 5) * 22}deg`,
                  } as CSSProperties
                }
              >
                <ellipse cx={13} cy={9} rx={16} ry={3.5} fill="#745b33" opacity={0.16} />
                <path
                  d="M0-4L26-5L25 5L0 5Z"
                  fill={i % 3 ? "#69a449" : "#90b759"}
                  stroke="#4b8245"
                  strokeWidth={1.4}
                />
                <path d="M2 0L24 0" stroke="#bad287" strokeWidth={1.3} />
              </g>
            </g>
          );
        })}
      </g>
      <g
        role="button"
        tabIndex={snips < PANDAN_CUT_STROKES ? 0 : -1}
        aria-label={step.action}
        aria-disabled={snips >= PANDAN_CUT_STROKES}
        className="pandan-action pandan-scissors-action"
        data-holding={h.holding}
        data-testid="pandan-action"
        transform={`translate(${PANDAN_CUT_PIVOT.x} ${PANDAN_CUT_PIVOT.y})`}
        {...h.bind}
      >
        <defs>
          <linearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#f5f6e8" />
            <stop offset=".42" stopColor="#dce4d6" />
            <stop offset="1" stopColor="#aabeb2" />
          </linearGradient>
        </defs>
        <g
          className="pandan-scissor-arm"
          data-blade="back"
          style={{ transform: `rotate(${-angle}deg)` }}
          pointerEvents="none"
        >
          <ScissorArm metal={metal} back />
        </g>
        {remaining > 0 && (
          <g
            key={snips}
            className={snips > 0 ? "pandan-cut-leaf-feed" : undefined}
            data-layer="pandan-leaves-at-blades"
            pointerEvents="none"
          >
            {[-5, 0, 5].map((y, i) => (
              <g key={y} transform={`translate(0 ${y})`}>
                <ellipse
                  cx={cutX + segmentLength - remaining / 2}
                  cy={6}
                  rx={remaining / 2}
                  ry={3}
                  fill="#775934"
                  opacity={0.12}
                />
                <path
                  d={`M${cutX + segmentLength - remaining} -4L${cutX + segmentLength} -4L${cutX + segmentLength} 5L${cutX + segmentLength - remaining} 5Z`}
                  fill={i === 1 ? "#7dad50" : "#629946"}
                  stroke="#487b42"
                  strokeWidth={1.3}
                />
                <path
                  d={`M${cutX + segmentLength - remaining + 2} 0H${cutX + segmentLength - 2}`}
                  stroke="#bad58b"
                  strokeWidth={1.2}
                />
              </g>
            ))}
          </g>
        )}
        <g
          className="pandan-scissor-arm"
          data-blade="front"
          style={{ transform: `rotate(${angle}deg)` }}
          pointerEvents="none"
        >
          <ScissorArm metal={metal} />
        </g>
        <circle r={9} fill="#cebd8d" stroke="#6c7c64" strokeWidth={2} pointerEvents="none" />
        <circle cy={-1} r={3.2} fill="#eee4c3" pointerEvents="none" />
        <g>
          <ellipse cx={57} rx={58} ry={77} fill="transparent" stroke="none" />
        </g>
      </g>
    </g>
  );
}
