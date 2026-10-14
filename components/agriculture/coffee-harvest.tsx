import { useId, type CSSProperties } from "react";
import { CoffeeGuide, CoffeeSprite } from "./coffee-art";
import { COFFEE_LAYOUT } from "./coffee-layout";
import type { CoffeeGesture } from "./use-coffee-gesture";

function Cherry() {
  return <CoffeeSprite name="cherry" x={-120} y={-133} width={240} height={252} />;
}

export function CoffeeHarvest({ gesture: g }: { gesture: CoffeeGesture }) {
  const rim = useId();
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
            <CoffeeSprite name="branch" x={-90} y={425} width={660} height={770} />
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
                  <path d="M100 1356Q430 1572 760 1356V1690H100Z" />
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
                        "--land-y": `${1435 - g.position.y}px`,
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
            <ellipse rx={130} ry={138} fill="transparent" />
            {g.detached && (
              <g className="coffee-fruit-detach">
                <Cherry />
              </g>
            )}
          </g>
        )}
      </g>
    </>
  );
}
