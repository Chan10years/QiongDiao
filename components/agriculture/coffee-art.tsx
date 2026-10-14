import { useId, type SVGProps } from "react";
import { COFFEE_LAYOUT, type CoffeePoint } from "./coffee-layout";
import { COFFEE_ART } from "./coffee-assets";
import { TeaCup } from "./tea-art";

export function CoffeeSprite({
  name,
  ...props
}: SVGProps<SVGImageElement> & { name: keyof typeof COFFEE_ART }) {
  return <image href={COFFEE_ART[name]} pointerEvents="none" {...props} />;
}

// Keep the tray and heap independent so the existing pour/cooling animations can layer them.
export function CoffeeBeans({
  roasted = false,
  compact = false,
}: {
  roasted?: boolean;
  compact?: boolean;
}) {
  return (
    <g
      data-layer={roasted ? "coffee-beans-roasted" : "coffee-beans-heap"}
      style={roasted ? { filter: "sepia(1) saturate(2) brightness(.52)" } : undefined}
    >
      <CoffeeSprite
        name="beans-heap-green"
        x={compact ? -105 : -131}
        y={compact ? -70 : -110}
        width={compact ? 210 : 400}
        height={compact ? 140 : 267}
      />
    </g>
  );
}

// Keep table beans outside the enlarged tray and away from the baked-in broom.
const scatteredBeans = [
  [90, -205, -14],
  [145, -225, 20],
  [570, -10, -28],
  [450, -85, 42],
  [305, 320, 16],
  [110, 330, -35],
  [60, 375, 63],
  [-72, 330, 22],
  [-161, 300, -18],
];

export function CoffeeScatteredBeans() {
  return (
    <g data-layer="coffee-scattered-beans" pointerEvents="none" aria-hidden="true">
      {scatteredBeans.map(([x, y, angle], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
          <CoffeeSprite name="bean-single-green" x={-40} y={-34} width={80} height={68} />
        </g>
      ))}
    </g>
  );
}

export function CoffeeTray({
  children,
  front = false,
}: {
  children?: React.ReactNode;
  front?: boolean;
}) {
  const rim = useId();
  return (
    <g pointerEvents="none" data-layer={front ? "coffee-tray-front" : "coffee-tray-back"}>
      <defs>
        <clipPath id={rim}>
          {/* Only redraw the near rim; the full tray would cover the separate bean mound. */}
          <path d="M-191 70Q70 202 330 70V225H-191Z" />
        </clipPath>
      </defs>
      <CoffeeSprite
        name="tray"
        x={-210}
        y={-150}
        width={560}
        height={373}
        clipPath={front ? `url(#${rim})` : undefined}
      />
      {children}
    </g>
  );
}
export function CoffeeGuide({ from, to }: { from: CoffeePoint; to: CoffeePoint }) {
  return (
    <g className="coffee-drag-guide" pointerEvents="none" aria-hidden="true">
      <path
        d={`M${from.x} ${from.y}Q${to.x + 70} ${(from.y + to.y) / 2} ${to.x} ${to.y}`}
        fill="none"
        stroke="#fff5b0"
        strokeWidth={8}
        strokeDasharray="8 20"
        strokeLinecap="round"
      />
      <path
        d={`m${to.x - 16} ${to.y - 19} 16 23 24-15`}
        fill="none"
        stroke="#fff5b0"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function CoffeeCup({ water, pouring = false }: { water: number; pouring?: boolean }) {
  const id = useId();
  const level = 324 - water * 90;
  return (
    <g data-layer="coffee-cup" transform="translate(-26 927) scale(1.8)">
      <defs>
        <clipPath id={`${id}-inside`}>
          <path d="M125 218Q181 196 237 218L224 321Q181 338 137 321Z" />
        </clipPath>
      </defs>
      <TeaCup />
      {water > 0 && (
        <g clipPath={`url(#${id}-inside)`} data-layer="coffee-liquid">
          <rect x={120} y={level} width={125} height={120} fill="#633320" opacity={0.94} />
          <ellipse cx={181} cy={level} rx={59} ry={12} fill="#b87636" />
          <path
            d={`M146 ${level + 17}v43`}
            fill="none"
            stroke="#fff6d8"
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.4}
          />
        </g>
      )}
      {pouring && (
        <g clipPath={`url(#${id}-inside)`} data-layer="coffee-filter-stream">
          <path
            d={`M181 218Q184 244 181 ${level}`}
            stroke="#783e20"
            strokeWidth={2.5}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}
      <g data-layer="coffee-cup-glass">
        <TeaCup front />
      </g>
    </g>
  );
}

export function CoffeeBrewStation({
  water = 0,
  wet = false,
  grounds = true,
  pouring = false,
}: {
  water?: number;
  wet?: boolean;
  grounds?: boolean;
  pouring?: boolean;
}) {
  const clip = useId();
  return (
    <g data-layer="coffee-brew-station">
      <CoffeeCup water={water} pouring={pouring} />
      <CoffeeSprite
        name="dripper"
        x={95}
        y={1024}
        width={430}
        height={340}
        data-layer="coffee-dripper"
      />
      <defs>
        <clipPath id={clip}>
          <ellipse cx={300} cy={1094} rx={152} ry={45} />
        </clipPath>
      </defs>
      {grounds && (
        <g clipPath={`url(#${clip})`} data-layer="coffee-powder-bed">
          <CoffeeSprite
            name="grounds"
            x={144}
            y={1061}
            width={313}
            height={77}
            className={wet ? "coffee-wet-grounds" : undefined}
          />
          {wet && <ellipse cx={300} cy={1097} rx={134} ry={29} fill="#66351e" opacity={0.25} />}
        </g>
      )}
    </g>
  );
}

export function CoffeeWater({ from, to }: { from: CoffeePoint; to: CoffeePoint }) {
  const id = useId();
  return (
    <g data-layer="coffee-water-stream" pointerEvents="none">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#99dcd8" stopOpacity={0.3} />
          <stop offset=".45" stopColor="#f5fffa" stopOpacity={0.9} />
          <stop offset="1" stopColor="#caf0e9" stopOpacity={0.3} />
        </linearGradient>
      </defs>
      <path
        d={`M${from.x} ${from.y - 4}C${from.x - 30} ${from.y + 5} ${to.x - 3} ${from.y + 75} ${to.x - 3} ${to.y}Q${to.x} ${to.y + 4} ${to.x + 3} ${to.y}C${to.x + 3} ${from.y + 75} ${from.x - 15} ${from.y + 12} ${from.x} ${from.y + 4}Z`}
        fill={`url(#${id})`}
      />
      <path
        className="coffee-water-glints"
        d={`M${from.x} ${from.y}C${from.x - 28} ${from.y + 9} ${to.x} ${from.y + 75} ${to.x} ${to.y}`}
        fill="none"
        stroke="#fffef0"
        strokeWidth={2}
        strokeDasharray="14 29 5 18"
        opacity={0.85}
      />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className="coffee-impact"
          style={{ animationDelay: `${i * -0.4}s` }}
          d={`M${to.x - 25} ${to.y}q25 12 49-1m-40-4q18-8 32 1`}
          fill="none"
          stroke="#fff5cc"
          strokeWidth={1.5}
        />
      ))}
    </g>
  );
}

export function CoffeeSteam() {
  const id = useId();
  return (
    <g data-layer="coffee-steam" pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff8de" stopOpacity={0} />
          <stop offset=".5" stopColor="#fff8de" stopOpacity={0.5} />
          <stop offset="1" stopColor="#fff8de" stopOpacity={0} />
        </linearGradient>
        <filter id={`${id}-soft`}>
          <feGaussianBlur stdDeviation={2} />
        </filter>
      </defs>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className="coffee-steam-wisp"
          style={{ animationDelay: `${i * -1.3}s`, animationDuration: `${3.8 + i * 0.7}s` }}
          d={`M${265 + i * 35} ${COFFEE_LAYOUT.filter.y - 5}c-20-34 20-52 3-80s-10-49 6-75c-8 37 17 43 3 79s-15 44-4 76Z`}
          fill={`url(#${id})`}
          filter={`url(#${id}-soft)`}
        />
      ))}
    </g>
  );
}
