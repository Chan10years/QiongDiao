import { useId, type SVGProps } from "react";
import { COFFEE_LAYOUT, type CoffeePoint } from "./coffee-layout";

export function CoffeeSprite({ name, ...props }: SVGProps<SVGImageElement> & { name: string }) {
  return <image href={`/art/agriculture/coffee/${name}.webp`} pointerEvents="none" {...props} />;
}

const beanPositions = [
  [-105, -20, -24],
  [-63, -39, 20],
  [-20, -45, -9],
  [23, -39, 28],
  [67, -24, -22],
  [100, -2, 12],
  [-82, 5, 24],
  [-38, -7, -15],
  [5, -5, 23],
  [46, 10, -12],
  [-42, 28, 30],
  [4, 29, -22],
  [80, 28, 30],
];
export function CoffeeBeans({
  roasted = false,
  parchment = false,
}: {
  roasted?: boolean;
  parchment?: boolean;
}) {
  return (
    <g className={parchment ? "coffee-parchment" : undefined}>
      {beanPositions.map(([x, y, angle], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
          <CoffeeSprite
            name={roasted ? "bean-roasted" : "bean-green"}
            x={-29}
            y={-24}
            width={58}
            height={48}
          />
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
  const id = useId();
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={id}>
          <path d="M-183 3Q0 87 183 3V110H-183Z" />
        </clipPath>
      </defs>
      <CoffeeSprite
        name="tray"
        x={-185}
        y={-80}
        width={370}
        height={170}
        clipPath={front ? `url(#${id})` : undefined}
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
  const { bottom, full } = COFFEE_LAYOUT.cup;
  const level = bottom - water * (bottom - full),
    radius = 104 - water * 25;
  return (
    <g data-layer="coffee-cup">
      <defs>
        <clipPath id={`${id}-inside`}>
          <path d="M246 1343Q300 1328 357 1343L403 1502Q309 1542 216 1502Z" />
        </clipPath>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#60341b" />
          <stop offset="1" stopColor="#9a4c1e" />
        </linearGradient>
        <radialGradient id={`${id}-surface`}>
          <stop stopColor="#9b562a" />
          <stop offset="1" stopColor="#4d291b" />
        </radialGradient>
      </defs>
      {water > 0 && (
        <g clipPath={`url(#${id}-inside)`} data-layer="coffee-liquid">
          <path
            d={`M${310 - radius} ${level}Q310 ${level - 18} ${310 + radius} ${level}L416 1527H202Z`}
            fill={`url(#${id}-body)`}
            opacity={0.94}
          />
          <ellipse
            cx={310}
            cy={level}
            rx={radius}
            ry={18}
            fill={`url(#${id}-surface)`}
            stroke="#d89950"
            strokeWidth={2}
          />
          <path
            d={`M${322 - radius} ${level + 2}Q309 ${level + 24} ${297 + radius} ${level + 2}`}
            fill="none"
            stroke="#efbd72"
            strokeWidth={2}
            opacity={0.6}
          />
        </g>
      )}
      {pouring && (
        <g clipPath={`url(#${id}-inside)`} data-layer="coffee-filter-stream">
          <path
            d={`M300 1320Q306 1360 308 ${level}`}
            stroke="#783e20"
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}
      <CoffeeSprite
        name="cup"
        x={COFFEE_LAYOUT.cup.x}
        y={COFFEE_LAYOUT.cup.y}
        width={COFFEE_LAYOUT.cup.width}
        height={COFFEE_LAYOUT.cup.height}
        data-layer="coffee-cup-glass"
      />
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
      <CoffeeSprite name="dripper" x={145} y={1087} width={310} height={260} />
      <defs>
        <clipPath id={clip}>
          <ellipse cx={300} cy={1140} rx={110} ry={33} />
        </clipPath>
      </defs>
      {grounds && (
        <g clipPath={`url(#${clip})`} data-layer="coffee-powder-bed">
          <CoffeeSprite
            name="grounds"
            x={187}
            y={1115}
            width={226}
            height={55}
            className={wet ? "coffee-wet-grounds" : undefined}
          />
          {wet && <ellipse cx={300} cy={1143} rx={97} ry={21} fill="#66351e" opacity={0.25} />}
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
          d={`M${265 + i * 35} 1135c-20-34 20-52 3-80s-10-49 6-75c-8 37 17 43 3 79s-15 44-4 76Z`}
          fill={`url(#${id})`}
          filter={`url(#${id}-soft)`}
        />
      ))}
    </g>
  );
}
