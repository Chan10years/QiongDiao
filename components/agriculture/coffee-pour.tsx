import { CoffeeBrewStation, CoffeeSprite, CoffeeSteam, CoffeeWater } from "./coffee-art";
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
      <g
        className={g.holding ? "coffee-kettle-position is-held" : "coffee-kettle-position"}
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      >
        <g
          className="coffee-kettle-shadow"
          data-layer="coffee-kettle-shadow"
          opacity={g.holding ? 0 : 1}
          pointerEvents="none"
          aria-hidden="true"
        >
          <ellipse cx={0} cy={128.1} rx={142.8} ry={21} fill="#876c43" opacity={0.22} />
        </g>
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
            <rect x={k.x} y={k.y} width={k.width} height={k.height} rx={50} fill="transparent" />
          </g>
        </g>
      </g>
      <CoffeeBrewStation water={water} wet={water > 0} pouring={g.pouring} impactX={impact.x} />
      {g.pouring && <CoffeeWater from={lip} to={impact} />}
      {water > 0 && <CoffeeSteam />}
    </g>
  );
}
