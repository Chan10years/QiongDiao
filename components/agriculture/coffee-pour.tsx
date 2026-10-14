import {
  CoffeeBrewStation,
  CoffeeGuide,
  CoffeeSprite,
  CoffeeSteam,
  CoffeeWater,
} from "./coffee-art";
import { COFFEE_LAYOUT, coffeeSpout } from "./coffee-layout";
import type { CoffeeGesture } from "./use-coffee-gesture";

export function CoffeePour({
  gesture: g,
  completed,
}: {
  gesture: CoffeeGesture;
  completed: boolean;
}) {
  const water = completed ? 1 : g.water;
  const position = g.busy ? COFFEE_LAYOUT.pour.start : g.position;
  const lip = coffeeSpout(position);
  const impact = { x: Math.max(240, Math.min(360, lip.x - 18)), y: COFFEE_LAYOUT.filter.y + 2 };
  const k = COFFEE_LAYOUT.kettle;
  return (
    <g className="coffee-pour-scene" data-pouring={g.pouring}>
      <CoffeeBrewStation water={water} wet={water > 0} pouring={g.pouring} />
      {g.pouring && (
        <>
          <CoffeeWater from={lip} to={impact} />
        </>
      )}
      <g
        className={g.holding ? "coffee-kettle-position is-held" : "coffee-kettle-position"}
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      >
        <g
          role="button"
          tabIndex={g.busy ? -1 : 0}
          aria-disabled={g.busy}
          aria-label="提壶注水"
          aria-describedby="coffee-key-help"
          className="coffee-object coffee-kettle"
          {...g.handlers}
        >
          <g
            className="coffee-kettle-tilt"
            style={{
              transformOrigin: `${k.spout.x}px ${k.spout.y}px`,
              transform: `rotate(${g.pouring ? k.angle : 0}deg)`,
            }}
          >
            <CoffeeSprite
              name="kettle"
              x={k.x}
              y={k.y}
              width={k.width}
              height={k.height}
              preserveAspectRatio="none"
            />
            <rect x={-125} y={-365} width={275} height={450} rx={50} fill="transparent" />
          </g>
        </g>
      </g>
      {water > 0 && <CoffeeSteam />}
      {!g.holding && !g.busy && water === 0 && (
        <CoffeeGuide from={{ x: 625, y: 1060 }} to={{ x: 468, y: 1015 }} />
      )}
    </g>
  );
}
