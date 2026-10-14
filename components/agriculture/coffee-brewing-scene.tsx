import { useId } from "react";
import { TeaKettle } from "./tea-art";
import { FlowingLiquid, OriginCup, OriginSprite } from "./origin-art";
import { CoffeeBrewBed } from "./coffee-brew-bed";
import { CoffeeSeed, CoffeeTray } from "./coffee-materials";
import {
  COFFEE_BREW_SURFACE,
  COFFEE_BREW_TRANSFORM,
  COFFEE_KETTLE_SCALE,
  COFFEE_KETTLE_SPOUT,
  COFFEE_POUR_LAYOUT,
} from "./coffee-brew-layout";
import type { OriginGesture } from "./use-origin-gesture";

export function BrewAccessories() {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer="coffee-brew-accessories">
      <CoffeeTray x={305} y={1450} scale={0.7}>
        {Array.from({ length: 28 }, (_, i) => {
          const radius = Math.sqrt((i + 0.5) / 28);
          return (
            <CoffeeSeed
              key={i}
              x={Math.cos(i * 2.39996) * radius * 110}
              y={-28 + Math.sin(i * 2.39996) * radius * 32}
              angle={(i * 47) % 180}
              roasted
            />
          );
        })}
      </CoffeeTray>
      <g transform="translate(535 1455) rotate(-12)">
        <defs>
          <linearGradient id={`${id}-wood`} x2="0.2" y2="1">
            <stop stopColor="#e7bf80" />
            <stop offset="1" stopColor="#b87b43" />
          </linearGradient>
        </defs>
        <ellipse cy={52} rx={92} ry={7} fill="#684222" opacity={0.08} />
        <path d="M-92-4L79-8L91 48L-79 59Z" fill="#e9d8af" stroke="#b49a72" strokeWidth={2} />
        <path
          d="M-92-4L-74 4L-62 54M-79 59L-66 45L88 34"
          fill="none"
          stroke="#c9b78f"
          strokeWidth={2}
        />
        <path
          d="M-63 13L68 6M-60 21L69 14M-55 40L71 30"
          stroke="#f9ebcb"
          strokeWidth={2}
          opacity={0.65}
        />
        <g transform="translate(4 15) rotate(22)">
          <ellipse cx={-40} cy={10} rx={34} ry={9} fill="#684222" opacity={0.1} />
          <path
            d="M-24-4L70-9Q83-8 81-1Q80 4 69 4L-24 8Z"
            fill={`url(#${id}-wood)`}
            stroke="#92663e"
            strokeWidth={2}
          />
          <ellipse
            cx={-42}
            cy={0}
            rx={27}
            ry={17}
            fill={`url(#${id}-wood)`}
            stroke="#92663e"
            strokeWidth={2}
          />
          <ellipse cx={-44} cy={-1} rx={19} ry={10} fill="#aa7142" />
          <path
            d="M-59 0Q-45-12-29-4M-20-1L68-4"
            fill="none"
            stroke="#f2d19a"
            strokeWidth={2}
            opacity={0.75}
          />
        </g>
      </g>
    </g>
  );
}

export function CoffeeBrewStation({
  water = 0,
  pouring = false,
  finished = false,
  grounds = 1,
}: {
  water?: number;
  pouring?: boolean;
  finished?: boolean;
  grounds?: number;
}) {
  return (
    <g transform={COFFEE_BREW_TRANSFORM} data-layer="coffee-brew-station">
      <OriginCup coffee fill={water} streamFrom={pouring ? { x: 300, y: 1258 } : undefined} />
      <OriginSprite name="coffee-dripper" x={140} y={1040} width={320} height={245} />
      <CoffeeBrewBed water={water} pouring={pouring} grounds={grounds} />
      {finished && (
        <path
          className="origin-steam"
          d="M275 1010q-20-30 0-60t0-50m45 110q20-35 0-60"
          stroke="#fffbe9"
          fill="none"
          strokeWidth={8}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

export function CoffeeRestingKettle() {
  return (
    <g pointerEvents="none">
      <ellipse
        cx={COFFEE_POUR_LAYOUT.start.x + 22}
        cy={COFFEE_POUR_LAYOUT.start.y + 111}
        rx={132}
        ry={10}
        fill="#79502b"
        opacity={0.1}
      />
      <g
        transform={`translate(${COFFEE_POUR_LAYOUT.start.x} ${COFFEE_POUR_LAYOUT.start.y}) scale(${COFFEE_KETTLE_SCALE})`}
      >
        <TeaKettle />
      </g>
    </g>
  );
}

export function CoffeeBrewingScene({
  gesture: g,
  completed,
}: {
  gesture: OriginGesture;
  completed: boolean;
}) {
  const spout = {
    x: g.position.x + COFFEE_KETTLE_SPOUT.x,
    y: g.position.y + COFFEE_KETTLE_SPOUT.y,
  };
  return (
    <g data-testid="coffee-brewing">
      <CoffeeBrewStation
        water={completed ? 1 : g.water}
        pouring={g.pouring}
        finished={g.accepted || completed}
      />
      {!g.holding && !g.pouring && (
        <ellipse
          cx={COFFEE_POUR_LAYOUT.start.x + 22}
          cy={COFFEE_POUR_LAYOUT.start.y + 111}
          rx={132}
          ry={10}
          fill="#79502b"
          opacity={0.1}
          pointerEvents="none"
        />
      )}
      <g
        role="button"
        aria-label="提壶注水"
        aria-describedby="origin-key-help"
        tabIndex={g.busy ? -1 : 0}
        className={
          g.holding
            ? "origin-object coffee-brew-kettle is-held"
            : "origin-object coffee-brew-kettle"
        }
        data-layer="coffee-kettle"
        data-held={g.holding}
        transform={`translate(${g.position.x} ${g.position.y})`}
        {...g.handlers}
      >
        <g
          transform={`translate(${COFFEE_KETTLE_SPOUT.x} ${COFFEE_KETTLE_SPOUT.y}) rotate(${g.pouring ? -12 : 0}) translate(${-COFFEE_KETTLE_SPOUT.x} ${-COFFEE_KETTLE_SPOUT.y}) scale(${COFFEE_KETTLE_SCALE})`}
        >
          <TeaKettle />
        </g>
        <rect x={-180} y={-410} width={375} height={530} fill="transparent" />
      </g>
      {g.pouring && <FlowingLiquid from={spout} to={COFFEE_BREW_SURFACE} />}
      <BrewAccessories />
    </g>
  );
}
