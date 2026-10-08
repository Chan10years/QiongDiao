import { useId, type CSSProperties } from "react";
import { CoffeeBeans, CoffeeGuide, CoffeeSprite, CoffeeTray, CoffeeWater } from "./coffee-art";
import { COFFEE_LAYOUT } from "./coffee-layout";
import type { CoffeeGesture } from "./use-coffee-gesture";

function Cherry() {
  return <CoffeeSprite name="cherry" x={-90} y={-100} width={180} height={189} />;
}

export function CoffeeHarvest({ gesture: g }: { gesture: CoffeeGesture }) {
  const rim = useId(),
    shell = useId();
  const processing = g.phase >= 1;
  const ready = g.phase >= 6;
  const tray = ready ? COFFEE_LAYOUT.roast.start : { x: 430, y: 1390 };
  return (
    <>
      <g
        className="coffee-harvest"
        data-accepted={g.accepted}
        data-detached={g.detached}
        data-holding={g.holding}
      >
        <g className="coffee-branch-entry">
          <g className="coffee-branch-sway">
            <CoffeeSprite name="branch" x={-80} y={425} width={800} height={870} />
            {!g.detached && (
              <g
                className="coffee-attached-cherry"
                transform={`translate(${COFFEE_LAYOUT.harvest.start.x} ${COFFEE_LAYOUT.harvest.start.y})`}
              >
                <Cherry />
              </g>
            )}
          </g>
        </g>
        <g className="coffee-basket-entry">
          <g className="coffee-basket-exit">
            <g className="coffee-basket-settle">
              <defs>
                <clipPath id={rim}>
                  <path d="M100 1368Q430 1640 760 1368V1690H100Z" />
                </clipPath>
              </defs>
              <CoffeeSprite
                name="basket"
                x={100}
                y={1230}
                width={660}
                height={428}
                data-layer="coffee-basket-back"
              />
              {g.accepted && (
                <g transform={`translate(${g.position.x} ${g.position.y})`}>
                  <g
                    className="coffee-fruit-land"
                    style={
                      {
                        "--land-x": `${430 - g.position.x}px`,
                        "--land-y": `${1415 - g.position.y}px`,
                      } as CSSProperties
                    }
                  >
                    <Cherry />
                  </g>
                </g>
              )}
              <CoffeeSprite
                name="basket"
                x={100}
                y={1230}
                width={660}
                height={428}
                clipPath={`url(#${rim})`}
                data-layer="coffee-basket-front"
              />
            </g>
          </g>
        </g>
        {!g.detached && !g.holding && (
          <CoffeeGuide from={{ x: 445, y: 1090 }} to={{ x: 476, y: 1245 }} />
        )}
        {!g.accepted && (
          <g
            role="button"
            tabIndex={0}
            aria-label="采摘成熟咖啡果"
            aria-describedby="coffee-key-help"
            className="coffee-object coffee-cherry"
            data-detached={g.detached}
            transform={`translate(${g.position.x} ${g.position.y})`}
            {...g.handlers}
          >
            <ellipse rx={103} ry={112} fill="transparent" />
            {g.detached && (
              <g className="coffee-fruit-detach">
                <Cherry />
              </g>
            )}
          </g>
        )}
      </g>
      {processing && (
        <g className="coffee-processing" data-phase={g.phase}>
          <g
            className="coffee-process-tray"
            style={{ transform: `translate(${tray.x}px, ${tray.y}px)` }}
          >
            <CoffeeTray />
            {g.phase === 1 && (
              <g className="coffee-sort-fruit">
                {[-70, 0, 70].map((x, i) => (
                  <g key={x} transform={`translate(${x} ${i === 1 ? -42 : -25}) scale(.58)`}>
                    <Cherry />
                  </g>
                ))}
              </g>
            )}
            {g.phase === 2 && (
              <g>
                <defs>
                  <clipPath id={`${shell}-left`}>
                    <rect x={-100} y={-120} width={100} height={230} />
                  </clipPath>
                  <clipPath id={`${shell}-right`}>
                    <rect y={-120} width={100} height={230} />
                  </clipPath>
                </defs>
                <g transform="translate(0 -30) scale(.8)">
                  <CoffeeSprite name="bean-green" x={-35} y={-25} width={70} height={60} />
                  <g className="coffee-pulp-left" clipPath={`url(#${shell}-left)`}>
                    <Cherry />
                  </g>
                  <g className="coffee-pulp-right" clipPath={`url(#${shell}-right)`}>
                    <Cherry />
                  </g>
                </g>
              </g>
            )}
            {g.phase >= 3 && (
              <g className={g.phase === 5 ? "coffee-hull-beans" : undefined}>
                <CoffeeBeans parchment={g.phase < 5} />
                {g.phase === 5 && (
                  <g className="coffee-hull-skins">
                    <CoffeeBeans parchment />
                  </g>
                )}
              </g>
            )}
            <CoffeeTray front />
          </g>
          {g.phase === 3 && (
            <g className="coffee-auto-wash">
              <CoffeeSprite name="kettle" x={500} y={1050} width={260} height={253} />
              <CoffeeWater from={{ x: 511, y: 1092 }} to={{ x: 440, y: 1370 }} />
            </g>
          )}
          {g.phase === 4 && (
            <g className="coffee-drying-light" pointerEvents="none">
              <ellipse cx={430} cy={1370} rx={170} ry={65} fill="#ffe7a0" opacity={0.25} />
            </g>
          )}
        </g>
      )}
    </>
  );
}
