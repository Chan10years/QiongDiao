import { FarmTapGuide } from "./farm-tap-guide";
import { type CSSProperties } from "react";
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
  const tray = COFFEE_LAYOUT.roast.tray;
  return (
    <g className="coffee-roast-scene" data-phase={g.phase} data-accepted={g.accepted}>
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
            <g>
              <CoffeeSprite name="bean-single-green" x={-40} y={-34} width={80} height={68} />
            </g>
          </g>
        </g>
      )}
      <g
        transform={`translate(${COFFEE_LAYOUT.roast.start.x} ${COFFEE_LAYOUT.roast.start.y}) scale(.8)`}
      >
        <FarmTapGuide x={65} y={40} visible={!g.busy && !g.holding} />
      </g>
      {g.accepted && (
        <>
          <g className="coffee-next-station" pointerEvents="none">
            <CoffeeBrewStation filling />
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
          </g>
          <text className="coffee-processing-note" x={431} y={925} textAnchor="middle">
            冷却、研磨后，准备冲泡
          </text>
        </>
      )}
    </g>
  );
}
