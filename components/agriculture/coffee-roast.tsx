import type { CSSProperties } from "react";
import {
  CoffeeBeans,
  CoffeeBrewStation,
  CoffeeGuide,
  CoffeeSprite,
  CoffeeTray,
} from "./coffee-art";
import type { CoffeeGesture } from "./use-coffee-gesture";

export function CoffeeRoast({ gesture: g }: { gesture: CoffeeGesture }) {
  return (
    <g className="coffee-roast-scene" data-phase={g.phase} data-accepted={g.accepted}>
      <g className="coffee-roaster-entry">
        <g className="coffee-roaster-exit">
          <CoffeeSprite
            name="roaster"
            x={440}
            y={915}
            width={345}
            height={452}
            data-layer="coffee-roaster"
          />
          {g.phase === 1 && (
            <g transform="translate(558 1160) scale(.34)">
              <g className="coffee-roasting-beans">
                <CoffeeBeans roasted />
              </g>
            </g>
          )}
        </g>
      </g>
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
            <ellipse rx={195} ry={100} fill="transparent" />
            <CoffeeTray />
            <CoffeeBeans />
            <CoffeeTray front />
          </g>
          {!g.holding && <CoffeeGuide from={{ x: 330, y: 1300 }} to={{ x: 543, y: 1080 }} />}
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
              <CoffeeBeans />
            </g>
          </g>
        </g>
      )}
      {g.phase >= 2 && g.phase < 4 && (
        <g className="coffee-cooling-tray" transform="translate(230 1425)">
          <CoffeeTray />
          <CoffeeBeans roasted />
          <CoffeeTray front />
        </g>
      )}
      {g.phase === 2 && (
        <g className="coffee-beans-out" transform="translate(480 1250) scale(.35)">
          <CoffeeBeans roasted />
        </g>
      )}
      {g.phase >= 3 && (
        <g className="coffee-grinder-entry">
          <g className="coffee-grinder-exit">
            <CoffeeSprite
              name="grinder"
              x={510}
              y={1130}
              width={250}
              height={300}
              className={g.phase === 3 ? "coffee-grinding" : undefined}
            />
            {g.phase === 3 && (
              <g className="coffee-grinder-beans" transform="translate(615 1170) scale(.35)">
                <CoffeeBeans roasted />
              </g>
            )}
          </g>
        </g>
      )}
      {g.phase >= 4 && (
        <g className="coffee-brew-arrive">
          <CoffeeBrewStation grounds={g.phase >= 5} />
        </g>
      )}
      {g.phase === 4 && (
        <g className="coffee-grounds-to-filter">
          <CoffeeTray />
          <CoffeeSprite name="grounds" x={-105} y={-53} width={210} height={65} />
          <CoffeeTray front />
        </g>
      )}
    </g>
  );
}
