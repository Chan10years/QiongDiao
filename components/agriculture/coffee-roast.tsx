import { useId, type CSSProperties } from "react";
import {
  CoffeeBeans,
  CoffeeScatteredBeans,
  CoffeeGuide,
  CoffeeSprite,
  CoffeeTray,
} from "./coffee-art";
import { COFFEE_LAYOUT } from "./coffee-layout";
import type { CoffeeGesture } from "./use-coffee-gesture";

export function CoffeeRoast({ gesture: g }: { gesture: CoffeeGesture }) {
  const rim = useId();
  return (
    <g className="coffee-roast-scene" data-phase={g.phase} data-accepted={g.accepted}>
      <defs>
        <clipPath id={rim}>
          <path d="M390 995Q600 1025 810 995V1500H390Z" />
        </clipPath>
      </defs>
      <g className="coffee-roaster-entry">
        <g className="coffee-roaster-exit">
          <CoffeeSprite
            name="roaster"
            x={390}
            y={930}
            width={420}
            height={560}
            data-layer="coffee-roaster"
          />
          {g.phase === 1 && (
            <g transform="translate(535 1250) scale(.62)">
              <g className="coffee-roasting-beans">
                {g.phase === 1 && <CoffeeBeans compact />}
                <g className={g.phase === 1 ? "coffee-beans-brown" : undefined}>
                  <CoffeeBeans roasted compact />
                </g>
              </g>
            </g>
          )}
        </g>
      </g>
      {!g.accepted && (
        <g transform={`translate(${COFFEE_LAYOUT.roast.start.x} ${COFFEE_LAYOUT.roast.start.y})`}>
          <CoffeeScatteredBeans />
        </g>
      )}
      {!g.accepted && (
        <>
          <g
            role="button"
            tabIndex={0}
            aria-label="倾倒生豆"
            aria-describedby="coffee-key-help"
            className="coffee-object coffee-bean-tray"
            transform={`translate(${g.position.x} ${g.position.y})`}
            {...g.handlers}
          >
            <ellipse cx={70} cy={25} rx={275} ry={170} fill="transparent" />
            <CoffeeTray />
            <CoffeeBeans />
            <CoffeeTray front />
          </g>
          {!g.holding && <CoffeeGuide from={{ x: 330, y: 1300 }} to={{ x: 600, y: 985 }} />}
        </>
      )}
      {g.phase === 0 && (
        <g>
          <g transform={`translate(${g.position.x} ${g.position.y})`}>
            <g
              className="coffee-tray-tip"
              style={
                {
                  "--tip-x": `${450 - g.position.x}px`,
                  "--tip-y": `${890 - g.position.y}px`,
                } as CSSProperties
              }
            >
              <CoffeeTray />
              <g className="coffee-tray-beans">
                <CoffeeBeans />
              </g>
              <CoffeeTray front />
            </g>
          </g>
          <g transform="translate(591 985) scale(.5)">
            <g className="coffee-beans-load">
              <CoffeeBeans compact />
            </g>
          </g>
          <CoffeeSprite
            name="roaster"
            x={390}
            y={930}
            width={420}
            height={560}
            clipPath={`url(#${rim})`}
          />
        </g>
      )}
    </g>
  );
}
