import { useId, type CSSProperties } from "react";
import {
  CoffeeBeans,
  CoffeeScatteredBeans,
  CoffeeSprite,
  CoffeeTray,
  CoffeeBrewStation,
} from "./coffee-art";
import { COFFEE_LAYOUT } from "./coffee-layout";
import type { CoffeeGesture } from "./use-coffee-gesture";

export function CoffeeRoast({ gesture: g }: { gesture: CoffeeGesture }) {
  const glow = useId();
  const tray = COFFEE_LAYOUT.roast.tray;
  return (
    <g className="coffee-roast-scene" data-phase={g.phase} data-accepted={g.accepted}>
      <defs>
        <filter
          id={glow}
          x="-40%"
          y="-40%"
          width="180%"
          height="180%"
          colorInterpolationFilters="sRGB"
        >
          <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="expanded" />
          <feFlood floodColor="#fff4a5" result="glow" />
          <feComposite in="glow" in2="expanded" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g className="coffee-roaster-entry">
        <g className="coffee-roaster-exit">
          <g
            className="coffee-roaster-shadow"
            data-layer="coffee-roaster-shadow"
            pointerEvents="none"
            aria-hidden="true"
            fill="#65401d"
            opacity={0.23}
          >
            <path d="M482 1169L560 1164L593 1173L507 1188Z" />
            <path d="M633 1177L720 1175L777 1184L665 1199Z" />
          </g>
          <CoffeeSprite
            name="roaster"
            x={440}
            y={670}
            width={420}
            height={560}
            data-layer="coffee-roaster"
          />
        </g>
      </g>
      <g className="coffee-tray-entry">
        <g className="coffee-roast-table-exit">
          <g transform={`translate(${tray.x} ${tray.y})`}>
            <CoffeeScatteredBeans />
            <g transform={`scale(${COFFEE_LAYOUT.roast.scale})`}>
              <CoffeeTray />
              <CoffeeBeans />
            </g>
          </g>
        </g>
      </g>
      {!g.accepted && (
        <g className="coffee-tray-entry">
          <g
            role="button"
            tabIndex={0}
            aria-label="处理高亮咖啡豆"
            aria-describedby="coffee-key-help"
            className="coffee-object coffee-pick-bean"
            data-holding={g.holding}
            transform={`translate(${g.position.x} ${g.position.y})`}
            {...g.handlers}
          >
            <ellipse rx={49} ry={44} fill="transparent" pointerEvents="all" />
            <g filter={`url(#${glow})`}>
              <CoffeeSprite name="bean-single-green" x={-40} y={-34} width={80} height={68} />
            </g>
          </g>
        </g>
      )}
      {g.accepted && (
        <>
          <g className="coffee-next-station" pointerEvents="none">
            <CoffeeBrewStation />
          </g>
          <g
            className="coffee-processing-bean"
            data-testid="coffee-processing-bean"
            pointerEvents="none"
            style={
              {
                "--bean-start-x": `${g.position.x}px`,
                "--bean-start-y": `${g.position.y}px`,
              } as CSSProperties
            }
          >
            <g className="coffee-processing-whole">
              <CoffeeSprite
                className="coffee-processing-colour"
                name="bean-single-green"
                x={-40}
                y={-34}
                width={80}
                height={68}
              />
            </g>
            <CoffeeSprite
              className="coffee-processing-grounds"
              name="grounds"
              x={-75}
              y={-28}
              width={150}
              height={56}
            />
          </g>
        </>
      )}
    </g>
  );
}
