import { useId } from "react";

import { LycheePeelSetting, LycheeBackdrop, LYCHEE_PEEL_LAYOUT } from "./lychee-peel-scene";
import type { OriginGesture, OriginGestureLayout } from "./use-origin-gesture";

// Shared anchors keep the visible fruit, basket opening and pointer hit areas aligned.
export const LYCHEE_HARVEST_LAYOUT: OriginGestureLayout = {
  start: { x: 434, y: 790 },
  target: { x: 430, y: 1350 },
  // Forgiving drop zone includes the rim and nearby space; success snaps to the basket.
  radius: { x: 360, y: 260 },
  phaseDelay: 1300,
  completionDelay: 3850,
};
const art = (name: string) => `/art/agriculture/lychee/${name}.png`;

function Fruit() {
  return (
    // Compensate for the new sprite's transparent padding to preserve the stem anchor.
    <image href={art("fruit-v2")} x={-380} y={-518} width={606} height={708} pointerEvents="none" />
  );
}

export function LycheeHarvestScene({ gesture: g }: { gesture: OriginGesture }) {
  const lip = useId();

  return (
    <>
      <LycheeBackdrop />
      {
        <g
          className="lychee-peel-arrival"
          data-entering={g.phase >= 0}
          pointerEvents="none"
          aria-hidden="true"
          data-testid="lychee-peel-transition"
        >
          <LycheePeelSetting
            backdrop={false}
            gesture={{ ...g, accepted: false, phase: -1, position: LYCHEE_PEEL_LAYOUT.start }}
          />
        </g>
      }

      <g
        className="lychee-harvest"
        data-accepted={g.accepted}
        data-detached={g.detached}
        data-holding={g.holding}
      >
        <defs>
          {/* The front rim masks deposited fruit; the basket interior stays behind it. */}
          <clipPath id={lip}>
            <path d="M95 1320Q430 1505 775 1320V1650H95Z" />
          </clipPath>
        </defs>

        <g className="lychee-branch-entry">
          <g className="lychee-branch-motion" key={String(g.detached)}>
            <image
              href={art("branch-v2")}
              x={-8}
              y={220}
              width={742}
              height={867}
              pointerEvents="none"
            />
          </g>
          {!g.detached && (
            <g className="lychee-attached-fruit" transform="translate(434 790)">
              <Fruit />
            </g>
          )}
        </g>
        <g className="lychee-basket-entry">
          <g className="lychee-basket-exit">
            <g className="lychee-basket-settle">
              <image
                href={art("basket")}
                x={70}
                y={1160}
                width={720}
                height={474}
                pointerEvents="none"
              />
              {g.accepted && (
                <g transform="translate(430 1350)">
                  <g className="lychee-fruit-land">
                    <Fruit />
                  </g>
                </g>
              )}
              <image
                href={art("basket")}
                x={70}
                y={1160}
                width={720}
                height={474}
                clipPath={`url(#${lip})`}
                pointerEvents="none"
              />
            </g>
          </g>
        </g>
        {!g.detached && !g.holding && (
          <g className="lychee-drag-guide" pointerEvents="none" aria-hidden="true">
            <path
              d="M478 960Q565 1080 465 1175"
              fill="none"
              stroke="#fff4b0"
              strokeWidth={12}
              strokeLinecap="round"
              strokeDasharray="13 23"
            />
            <path
              d="m444 1150 17 38 35-24"
              fill="none"
              stroke="#fff4b0"
              strokeWidth={13}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
        {!g.accepted && (
          <g
            role="button"
            tabIndex={0}
            aria-label="采收成熟荔枝"
            aria-describedby="origin-key-help"
            className="origin-object lychee-pick"
            data-detached={g.detached}
            transform={`translate(${g.position.x} ${g.position.y})`}
            {...g.handlers}
          >
            <ellipse cx={0} cy={95} rx={195} ry={170} fill="transparent" />
            {g.detached && (
              <g className="lychee-fruit-detach">
                <Fruit />
              </g>
            )}
          </g>
        )}
      </g>
    </>
  );
}
