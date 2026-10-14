import { useId, type ReactNode } from "react";
import { Contact } from "./pandan-art";
import {
  iceWaterSurface,
  vesselSurface,
  ICE_WATER_INTERIOR,
  ICE_WATER_POUR_EDGE,
  ICE_WATER_SPOUT,
} from "./pandan-water-layout";

export const LEAF_JUICE = "#43863c",
  COCONUT_MILK = "#f5f2df",
  PANDAN_MILK = "#9ac479";
const outline = "#71654a";
export const FILM_JAR_INTERIOR = [
  { x: -99, y: -180 },
  { x: 100, y: -180 },
  { x: 84, y: 161 },
  { x: 0, y: 181 },
  { x: -87, y: 160 },
];
export const FILM_JAR_SPOUT = { x: -113, y: -190 };
export const FILM_JAR_POUR_EDGE = { x: -99, y: -180 };
export const FILM_BOWL_INTERIOR = Array.from({ length: 32 }, (_, i) => ({
  x: 164 * Math.cos((i * Math.PI) / 16),
  y: 60 * Math.sin((i * Math.PI) / 16),
}));
export const FILM_POT_INTERIOR = Array.from({ length: 32 }, (_, i) => ({
  x: 171 * Math.cos((i * Math.PI) / 16),
  y: 65 * Math.sin((i * Math.PI) / 16),
}));

export function Frond({ bend = 0 }: { bend?: number }) {
  const id = useId();
  return (
    <g transform={`rotate(${bend})`} pointerEvents="none">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#286d43" />
          <stop offset=".44" stopColor="#6ba84c" />
          <stop offset=".5" stopColor="#b4ce76" />
          <stop offset=".56" stopColor="#578f42" />
          <stop offset="1" stopColor="#2a7546" />
        </linearGradient>
      </defs>
      <path
        d="M0 0C-25-106-12-314 71-450C33-272 38-113 0 0Z"
        fill={`url(#${id})`}
        stroke="#356d42"
        strokeWidth="2.8"
      />
      <path
        d="M0-3C10-175 22-291 71-450"
        stroke="#cee096"
        strokeWidth="2"
        fill="none"
        opacity=".72"
      />
      <path d="M-4-64C-3-201 17-334 50-402" stroke="#87b75b" strokeWidth="1.7" fill="none" />
    </g>
  );
}
export function LeafRosette({ picked = false }: { picked?: boolean }) {
  return (
    <g pointerEvents="none">
      <Contact y={15} width={225} />
      {[-80, -62, -45, -28, -10, 12, 28, 48, 68, 82].map((angle, i) => (
        <g key={angle} transform={`rotate(${angle}) scale(${0.72 + (i % 3) * 0.12})`}>
          <Frond />
        </g>
      ))}
      {!picked && (
        <g transform="rotate(21)">
          <Frond />
        </g>
      )}
      <path
        d="M-16-16Q-34 8-18 23Q0 34 24 22L30-14"
        fill="#859156"
        stroke="#5d7843"
        strokeWidth="3"
      />
    </g>
  );
}
export const LEAF_PIECE_PLACEMENTS = [
  [-93, 0, -23],
  [-47, -18, 13],
  [10, -12, -34],
  [65, -5, 18],
  [-64, 26, 24],
  [-4, 23, -14],
  [60, 24, -26],
  [-25, 3, 8],
  [28, 5, 34],
  [-72, 8, -9],
  [79, 10, 3],
  [2, 36, 16],
  [-97, 25, 11],
  [90, 28, -17],
  [47, 40, 5],
  [-44, 39, -8],
  [12, -35, -8],
  [66, -27, 9],
];
export function LeafPile({
  segments = false,
  count = 12,
  movement = 0,
}: {
  segments?: boolean;
  count?: number;
  movement?: number;
}) {
  const positions = LEAF_PIECE_PLACEMENTS;
  return (
    <g
      pointerEvents="none"
      data-layer={segments ? "film-leaf-pieces" : "film-whole-leaves"}
      data-count={count}
    >
      {positions.slice(0, count).map(([x, y, r], i) => (
        <g
          key={i}
          transform={
            segments
              ? `translate(${x * 0.84 + Math.sin(i * 3 + movement) * movement * 3} ${y * 0.7 - 6}) rotate(${r + movement * 6})`
              : `translate(${((i % 3) - 1) * 3} ${-17 + (i % 4) * 11}) rotate(${[-5, 4, -2, 6][i % 4] + movement * 2})`
          }
          data-leaf={i}
        >
          <path
            d={segments ? "M-23-9H23V9H-23Z" : "M-134 7C-100-20 23-26 135-4C45-10-79-1-134 7Z"}
            fill={i % 3 ? "#4d923f" : "#8ab957"}
            stroke="#3e7539"
            strokeWidth="1.8"
          />
          <path
            d={segments ? "M-23-2H23M-23 3H23" : "M-126 4C-66-12 44-20 128-5"}
            stroke="#b4d277"
            fill="none"
            strokeWidth="1.5"
          />
        </g>
      ))}
    </g>
  );
}
export function MeatPile({ count = 12, brown = false }: { count?: number; brown?: boolean }) {
  const points = [
    [-85, 9, -20],
    [-49, -12, 12],
    [-8, -6, -12],
    [42, -12, 15],
    [78, 7, -17],
    [-60, 30, 22],
    [-18, 19, 5],
    [24, 26, -10],
    [61, 32, 18],
    [0, 43, 10],
    [-20, 1, -24],
    [38, 7, -32],
  ];
  return (
    <g pointerEvents="none">
      {points.slice(0, count).map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <ellipse cy={16} rx={23} ry={4} fill="#74694e" opacity=".16" />
          <path d="M-22-11L13-17L26-7L-10 1Z" fill="#fff9e7" stroke="#b4ad8b" strokeWidth="1.5" />
          <path d="M-22-11L-10 1L-11 18L-21 9Z" fill="#dad6bc" stroke="#b4ad8b" strokeWidth="1.5" />
          <path
            d="M-10 1L26-7L24 10L-11 18Z"
            fill={brown ? "#916344" : "#efecd6"}
            stroke="#b4ad8b"
            strokeWidth="1.5"
          />
        </g>
      ))}
    </g>
  );
}
/** Materials are drawn between the interior and near wall, at the same ellipse perspective. */
export function FilmBowl({
  children,
  liquid,
  amount = 0,
  cloth = false,
  bamboo = false,
  shadow = true,
  fluidTilt = 0,
}: {
  children?: ReactNode;
  liquid?: string;
  amount?: number;
  cloth?: boolean;
  bamboo?: boolean;
  shadow?: boolean;
  fluidTilt?: number;
}) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer="film-bowl" data-material={bamboo ? "bamboo" : "ceramic"}>
      {shadow && <Contact y={92} width={171} />}
      <defs>
        <linearGradient id={`${id}-body`}>
          <stop stopColor={bamboo ? "#c99d5e" : "#c1d1bf"} />
          <stop offset=".5" stopColor={bamboo ? "#ebce91" : "#edf0da"} />
          <stop offset="1" stopColor={bamboo ? "#c89c5f" : "#bdcdb8"} />
        </linearGradient>
        <clipPath id={`${id}-well`}>
          <ellipse rx={164} ry={60} />
        </clipPath>
      </defs>
      <path
        d="M-164-4Q-156 91 0 94Q151 92 165-4Z"
        fill={`url(#${id}-body)`}
        stroke={outline}
        strokeWidth="3.5"
      />
      {bamboo && (
        <g stroke="#b18a51" strokeWidth="2.5">
          <path d="M-153 22Q0 100 153 22M-138 53Q0 118 137 53M-105 78L-118 7M-55 88L-62 15M0 94V21M56 89L65 14M108 75L121 5" />
        </g>
      )}
      <ellipse
        rx={165}
        ry={66}
        fill={bamboo ? "#d4b477" : "#dbe4ce"}
        stroke={outline}
        strokeWidth="3.5"
      />
      <ellipse rx={153} ry={55} fill={bamboo ? "#efd8a3" : "#cbd8c3"} />
      <path
        d="M-138-15Q0-82 140-13"
        fill="none"
        stroke={bamboo ? "#a38a55" : "#7a9784"}
        strokeWidth="3"
      />
      {cloth && (
        <path
          d="M-173-37Q-128-91-63-56L-10-69L51-56Q132-85 175-23L153 42L170 110L104 92L69 53L-58 57L-96 115L-160 93L-144 31Z"
          fill="#ede0b6"
          stroke="#b29f76"
          strokeWidth="2.5"
        />
      )}
      <g clipPath={`url(#${id}-well)`}>
        {liquid && amount > 0 && (
          <g
            transform={`rotate(${-fluidTilt})`}
            data-layer="film-bowl-liquid"
            data-amount={amount.toFixed(3)}
          >
            {fluidTilt === 0 ? (
              <ellipse cy={20 - amount * 27} rx={148} ry={44} fill={liquid} />
            ) : (
              <path
                d={`M-500 ${vesselSurface(FILM_BOWL_INTERIOR, amount * 0.48, fluidTilt)}H500V500H-500Z`}
                fill={liquid}
              />
            )}
            <path
              d="M-111-7Q-55-38 24-27"
              fill="none"
              stroke="#fffae0"
              strokeWidth="3"
              opacity=".48"
            />
          </g>
        )}
        {children}
      </g>
      <path
        d="M-164 0Q0 110 165 0Q151 93 0 95Q-150 93-164 0Z"
        fill={`url(#${id}-body)`}
        stroke={outline}
        strokeWidth="3.5"
      />
      {bamboo && (
        <g stroke="#b18a51" strokeWidth="2.5" fill="none">
          <path d="M-151 28Q0 104 151 28M-137 49Q0 119 137 49M-112 70L-127 32M-62 88L-71 52M-9 94L-11 63M44 91L50 60M96 79L111 43M-92 79Q0 106 93 79" />
        </g>
      )}
      <path
        d="M-164 0Q0 110 165 0"
        fill="none"
        stroke={bamboo ? "#e6c88c" : "#e9eed8"}
        strokeWidth="9"
      />
      <path d="M-164 2Q0 112 165 2" fill="none" stroke={outline} strokeWidth="2.5" />
      {cloth && (
        <g fill="#e9dcaf" stroke="#b29f76" strokeWidth="2.3">
          <path d="M-127 38L-148 109L-96 120L-60 67Q-96 61-127 38Z" />
          <path d="M81 64L112 108L167 96L148 30Q123 52 81 64Z" />
        </g>
      )}
    </g>
  );
}
export function FilmBoard({ children }: { children?: ReactNode }) {
  return (
    <g pointerEvents="none">
      <Contact y={94} width={240} />
      <path
        d="M-225-60L211-76Q229-70 234-52L241 71Q230 89 209 88L-215 94Q-241 89-242 69L-249-38Q-249-58-225-60Z"
        fill="#b68c54"
        stroke="#8b6f45"
        strokeWidth="3"
      />
      <path
        d="M-223-62L211-78Q227-70 228-53L234 59Q224 73 204 71L-214 80Q-233 73-234 55L-241-41Q-241-59-223-62Z"
        fill="#e1c58b"
        stroke="#9e7e4c"
        strokeWidth="3"
      />
      <path
        d="M-204-24L191-39M-201 6L187-9M-193 41L181 28"
        stroke="#c19c61"
        strokeWidth="2"
        opacity=".5"
      />
      {children}
    </g>
  );
}
export function FilmCoconut({
  open = false,
  meat = true,
  hole = false,
}: {
  open?: boolean;
  meat?: boolean;
  hole?: boolean;
}) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer="film-coconut">
      <defs>
        <radialGradient id={id} cx=".3" cy=".2">
          <stop stopColor="#cfab75" />
          <stop offset=".55" stopColor="#a87a4c" />
          <stop offset="1" stopColor="#795334" />
        </radialGradient>
      </defs>
      {open ? (
        <>
          <path
            d="M-106-14Q-105 101 0 106Q110 95 107-14Z"
            fill={`url(#${id})`}
            stroke="#725435"
            strokeWidth="3.5"
          />
          <ellipse cy={-14} rx={106} ry={62} fill="#60472f" stroke="#947046" strokeWidth="7" />
          <ellipse cy={-14} rx={95} ry={52} fill={meat ? "#fcf6e2" : "#ac8756"} />
          <ellipse cy={-9} rx={70} ry={35} fill={meat ? "#d7d8bf" : "#7d5c3c"} />
          <path
            d="M-66-6Q-6-54 68-8"
            fill="none"
            stroke={meat ? "#b2b69b" : "#624a33"}
            strokeWidth="3"
          />
          <path
            d="M-86-31Q-23-83 84-31"
            fill="none"
            stroke="#fffbe8"
            strokeWidth="5"
            opacity={meat ? 0.7 : 0}
          />
        </>
      ) : (
        <>
          <path
            d="M-97-31Q-89-113 1-118Q106-108 118-20Q133 92 30 116Q-93 125-111 38Q-120-3-97-31Z"
            fill={`url(#${id})`}
            stroke="#785636"
            strokeWidth="4"
          />
          {Array.from({ length: 22 }, (_, i) => (
            <path
              key={i}
              d={`M${-85 + (i % 7) * 27} ${-70 + Math.floor(i / 7) * 44}q-5 25 12 38`}
              fill="none"
              stroke={i % 2 ? "#d1ac74" : "#805b39"}
              strokeWidth="2"
              opacity=".65"
            />
          ))}
          <g fill="#755338" stroke="#a78b5b" strokeWidth="2">
            <ellipse cx={20} cy={-65} rx={10} ry={8} fill={hole ? "#3a3427" : undefined} />
            <ellipse cx={44} cy={-45} rx={9} ry={7} />
            <ellipse cy={-40} rx={8} ry={7} />
          </g>
        </>
      )}
    </g>
  );
}
export function FilmBag({ squeeze = 0, green = true }: { squeeze?: number; green?: boolean }) {
  const id = useId();
  return (
    <g
      transform={`scale(${1 - squeeze * 0.16} ${1 + squeeze * 0.05})`}
      pointerEvents="none"
      data-layer="film-bag"
    >
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#cabb90" />
          <stop offset=".5" stopColor="#f4e7be" />
          <stop offset="1" stopColor="#b7a579" />
        </linearGradient>
      </defs>
      <path
        d="M-18-88Q-51-121-50-147L-24-153L-3-112L20-151L44-142Q40-110 16-87L68 23Q84 104 0 121Q-80 101-65 24Z"
        fill={`url(#${id})`}
        stroke="#9b8964"
        strokeWidth="3"
      />
      <path
        d="M-40-10Q0-35 40-11L58 45Q57 95 0 104Q-56 85-52 38Z"
        fill={green ? "#507e3c" : "#cec9ab"}
        opacity=".42"
      />
      <path
        d="M-28-77Q-60 28-27 92M24-78Q61 34 26 99M-8-83Q-29 59-5 105M7-85Q24 63 12 110"
        fill="none"
        stroke="#a99a74"
        strokeWidth="2.5"
      />
      <path d="M-21-84Q0-71 22-85" fill="none" stroke="#837650" strokeWidth="5" />
      <path
        d="M-38 20L42 30M-47 42L49 52M-45 63L43 70"
        fill="none"
        stroke="#e8ddbc"
        strokeWidth="1.5"
        opacity=".7"
      />
    </g>
  );
}
export function FilmScissors({ closed = 0 }: { closed?: number }) {
  return (
    <g pointerEvents="none" data-layer="film-scissors">
      {[-1, 1].map((side) => (
        <g key={side} transform={`rotate(${side * (22 - closed * 22)})`}>
          <path
            d={`M-7 ${side * 6}L-130 ${side * 3}Q-140 ${side * 3}-144 0Q-143 ${side * 9}-126 ${side * 12}L11 ${side * 14}Z`}
            fill={side < 0 ? "#99afa1" : "#dbe4d0"}
            stroke="#6c806c"
            strokeWidth="2.5"
          />
          <path
            d={`M5 ${side * 4}L64 ${side * 27}`}
            stroke="#688771"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <ellipse
            cx={81}
            cy={side * 34}
            rx={24}
            ry={18}
            fill="none"
            stroke="#416b50"
            strokeWidth="9"
          />
          <path d={`M-8 ${side * 8}L-128 ${side * 7}`} stroke="#fbfae7" strokeWidth="2.2" />
        </g>
      ))}
      <circle r={9} fill="#dbbc7d" stroke="#69745b" strokeWidth="2.5" />
      <circle r={3} fill="#827854" />
    </g>
  );
}
export function FilmSpoon() {
  return (
    <g pointerEvents="none">
      <path
        d="M-6-155Q0-173 8-158L10-22L-8-21Z"
        fill="#ceac6b"
        stroke="#886c46"
        strokeWidth="2.5"
      />
      <ellipse cy={-3} rx={24} ry={37} fill="#b58c50" stroke="#886c46" strokeWidth="2.5" />
      <path d="M-15-13Q-22 6-8 22" fill="none" stroke="#e1c080" strokeWidth="3" />
    </g>
  );
}
export function FilmKnife() {
  return (
    <g pointerEvents="none">
      <path
        d="M-139-19L-26-19L-25 25Q-94 37-143 16Z"
        fill="#d6dfcf"
        stroke="#79836c"
        strokeWidth="3"
      />
      <path d="M-138 16Q-100 32-28 20" stroke="#fbf7e4" strokeWidth="3" fill="none" />
      <path
        d="M-26-20L68-20Q86-19 85 9L84 23L-25 24Z"
        fill="#826348"
        stroke="#614e38"
        strokeWidth="3"
      />
      <circle cx={16} cy={1} r={4} fill="#d8bb83" />
      <circle cx={58} cy={1} r={4} fill="#d8bb83" />
    </g>
  );
}
export function FilmPitcher({
  fill = 0.84,
  tilt = 0,
  color = COCONUT_MILK,
  ice = false,
  pouring = false,
}: {
  fill?: number;
  tilt?: number;
  color?: string;
  ice?: boolean;
  pouring?: boolean;
}) {
  const id = useId();
  const surface = iceWaterSurface(fill, tilt);
  return (
    <g
      transform={`rotate(${tilt})`}
      pointerEvents="none"
      data-layer="film-pitcher"
      data-fill={fill.toFixed(3)}
    >
      <defs>
        <clipPath id={id}>
          <path
            d={`${ICE_WATER_INTERIOR.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")}Z`}
          />
        </clipPath>
        <linearGradient id={`${id}-glass`}>
          <stop stopColor="#e9edd5" stopOpacity=".6" />
          <stop offset=".5" stopColor="#d7e6d5" stopOpacity=".16" />
          <stop offset="1" stopColor="#a8c6ad" stopOpacity=".5" />
        </linearGradient>
      </defs>
      <path d="M70-49Q147-57 134 34Q129 82 75 72" fill="none" stroke="#698b77" strokeWidth="13" />
      <path d="M72-49Q131-51 121 34Q117 67 77 60" fill="none" stroke="#e7e8ce" strokeWidth="6" />
      <path
        d="M-68-98L-104-106L-104-94L-74-79L-74 73Q-73 119 5 118Q79 118 77 74L67-96Q9-117-68-98Z"
        fill={`url(#${id}-glass)`}
        stroke={outline}
        strokeWidth="3.5"
      />
      <g clipPath={`url(#${id})`}>
        <g transform={`rotate(${-tilt})`} data-layer="film-pitcher-level" data-surface={surface}>
          {fill > 0 && (
            <>
              <path d={`M-240 ${surface}H240V240H-240Z`} fill={color} opacity={ice ? 0.72 : 0.98} />
              <ellipse cy={surface} rx={180} ry={8} fill="#fffbe0" opacity=".25" />
              {ice &&
                [-1, 0, 1].map((n) => (
                  <path
                    key={n}
                    d={`M${n * 32 - 10} ${surface + 12}l17-3 5 19-17 5Z`}
                    fill="#effaec"
                    stroke="#98bcb0"
                    strokeWidth="1.5"
                  />
                ))}
            </>
          )}
        </g>
      </g>
      {pouring && fill > 0 && (
        <path
          data-layer="film-pour-channel"
          d={`M${ICE_WATER_POUR_EDGE.x} ${ICE_WATER_POUR_EDGE.y}L${ICE_WATER_SPOUT.x} ${ICE_WATER_SPOUT.y}`}
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
        />
      )}
      <path
        d="M-60-75L-59 69Q-55 93-23 100"
        fill="none"
        stroke="#fffae2"
        strokeWidth="5"
        opacity=".8"
        strokeLinecap="round"
      />
      <path
        d="M-68-98Q-1-119 65-97Q84-88 65-80Q3-66-66-91L-104-94"
        fill="none"
        stroke={outline}
        strokeWidth="3.5"
      />
      <path d="M-62-100Q0-114 58-98" fill="none" stroke="#f4f4dc" strokeWidth="2.5" />
      <circle cx={-104} cy={-94} r={0.1} fill="none" data-testid="film-pitcher-spout" />
    </g>
  );
}
export function FilmJar({
  fill = 0,
  green = true,
  grind = 0,
  loaded = 0,
  lid = false,
  lidOffset = 0,
  tilt = 0,
  pouring = false,
}: {
  fill?: number;
  green?: boolean;
  grind?: number;
  loaded?: number;
  lid?: boolean;
  lidOffset?: number;
  tilt?: number;
  pouring?: boolean;
}) {
  const id = useId();
  const surface = vesselSurface(FILM_JAR_INTERIOR, fill, tilt);
  return (
    <g transform={`rotate(${tilt})`} pointerEvents="none" data-layer="film-blender-jar">
      <defs>
        <clipPath id={id}>
          <path
            d={`${FILM_JAR_INTERIOR.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ")}Z`}
          />
        </clipPath>
        <linearGradient id={`${id}-glass`}>
          <stop stopColor="#e9ecda" stopOpacity=".65" />
          <stop offset=".4" stopColor="#f1f2dc" stopOpacity=".1" />
          <stop offset="1" stopColor="#afcbb7" stopOpacity=".5" />
        </linearGradient>
      </defs>
      <path
        d="M102-132Q177-145 164 51Q160 120 94 100"
        fill="none"
        stroke="#6f8d7c"
        strokeWidth="16"
      />
      <path
        d="M104-130Q158-136 151 51Q149 101 96 88"
        fill="none"
        stroke="#dde6ce"
        strokeWidth="7"
      />
      <path
        d="M-113-190L-98 164Q0 217 100 164L118-190Z"
        fill={`url(#${id}-glass)`}
        stroke={outline}
        strokeWidth="3.7"
      />
      <g clipPath={`url(#${id})`}>
        {fill > 0 && (
          <g transform={`rotate(${-tilt})`}>
            <path
              data-layer="film-jar-water"
              d={`M-350 ${surface}H350V370H-350Z`}
              fill="#a8cdc0"
              opacity=".66"
            />
            {grind > 0 && (
              <path
                d={`M-350 ${surface}H350V370H-350Z`}
                fill={green ? LEAF_JUICE : COCONUT_MILK}
                opacity={Math.min(1, grind * 1.7)}
              />
            )}
            <ellipse
              cy={surface}
              rx={130}
              ry={13}
              fill={grind ? (green ? "#86b95b" : "#faf8e8") : "#d9e9d7"}
            />
          </g>
        )}
        {loaded > 0 && grind < 0.95 && (
          <g
            transform={`translate(0 ${130 - (green ? fill * 105 : loaded * 22)}) scale(.65 ${0.7 - grind * 0.45})`}
            opacity={1 - grind}
          >
            {green ? (
              <LeafPile segments count={Math.ceil(loaded * 14)} movement={grind * 3} />
            ) : (
              <MeatPile count={Math.ceil(loaded * 12)} />
            )}
          </g>
        )}
        {grind > 0 && grind < 1 && (
          <g
            className="pandan-film-vortex"
            fill="none"
            stroke={green ? "#b1cf6e" : "#dddec4"}
            strokeWidth="5"
            opacity=".55"
          >
            <path
              d={`M-97 ${surface + 33}Q0 ${surface + 67} 98 ${surface + 25}M-78 ${surface + 83}Q0 ${surface + 115} 81 ${surface + 70}M-42 ${surface + 142}Q0 ${surface + 161} 43 ${surface + 134}`}
            />
          </g>
        )}
      </g>
      {pouring && fill > 0 && (
        <path
          data-layer="film-pour-channel"
          d="M-99-180L-113-190"
          stroke={green ? LEAF_JUICE : COCONUT_MILK}
          strokeWidth="13"
          strokeLinecap="round"
          fill="none"
        />
      )}
      <path
        d="M-90-156L-77 147"
        stroke="#fffce4"
        strokeWidth="6"
        opacity=".66"
        strokeLinecap="round"
      />
      <path d="M68-155L55 148" stroke="#dbead5" strokeWidth="3" opacity=".6" />
      <ellipse
        cy={-190}
        rx={115}
        ry={30}
        fill="#d8e6cd"
        fillOpacity=".42"
        stroke={outline}
        strokeWidth="3.5"
      />
      {lid && (
        <g transform={`translate(0 ${lidOffset})`} data-layer="film-jar-lid">
          <path
            d="M-115-189V-207Q0-242 115-207V-189Q0-164-115-189Z"
            fill="#527f61"
            stroke={outline}
            strokeWidth="3"
          />
          <ellipse cy={-212} rx={42} ry={13} fill="#d9c390" stroke={outline} strokeWidth="3" />
        </g>
      )}
    </g>
  );
}
export function FilmMotor({ running = false }: { running?: boolean }) {
  return (
    <g pointerEvents="none">
      <Contact y={278} width={126} />
      <path
        d="M-94 184L96 184L125 267Q0 294-124 267Z"
        fill="#477b61"
        stroke={outline}
        strokeWidth="4"
      />
      <path d="M-95 187Q0 218 96 187" fill="none" stroke="#b2c696" strokeWidth="5" />
      <path d="M-94 250Q0 274 96 250" fill="none" stroke="#325e4c" strokeWidth="5" />
      <circle cy={242} r={23} fill="#dbc392" stroke={outline} strokeWidth="3" />
      <path
        d={`M0 224L${running ? 13 : 0} 242`}
        stroke="#597750"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M-78 213L-65 249"
        stroke="#a7c7a0"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".55"
      />
    </g>
  );
}
export function FilmLid() {
  return (
    <g pointerEvents="none" data-layer="film-removed-lid">
      <path
        d="M-115 1V-17Q0-52 115-17V1Q0 26-115 1Z"
        fill="#527f61"
        stroke={outline}
        strokeWidth="3"
      />
      <ellipse cy={-22} rx={42} ry={13} fill="#d9c390" stroke={outline} strokeWidth="3" />
    </g>
  );
}
export function FilmPot({
  green = 0,
  heat = false,
  sugar = false,
  stirred = 0,
  burner = true,
  amount = 1,
  fluidTilt = 0,
}: {
  green?: number;
  heat?: boolean;
  sugar?: boolean;
  stirred?: number;
  burner?: boolean;
  amount?: number;
  fluidTilt?: number;
}) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer="film-pot">
      {burner && (
        <>
          <Contact y={184} width={192} />
          <path
            d="M-182 127L180 127L198 173Q0 209-198 173Z"
            fill="#477c61"
            stroke={outline}
            strokeWidth="3.5"
          />
          <ellipse cy={130} rx={157} ry={31} fill="#a69562" stroke={outline} strokeWidth="3" />
        </>
      )}
      {heat && (
        <g fill="#d59c54" opacity=".8">
          <path d="M-93 132Q-112 105-92 88Q-89 109-73 104Q-70 128-93 132ZM69 132Q46 109 70 84Q74 106 83 99Q104 119 85 134Z" />
        </g>
      )}
      <path
        d="M-170 0L-144 115Q0 175 145 113L171-1Z"
        fill="#cbd8bf"
        stroke={outline}
        strokeWidth="4"
      />
      <path
        d="M-166 17L-209 12Q-231 24-211 44L-160 56M165 16L212 12Q234 22 213 43L163 56"
        fill="#6e967b"
        stroke={outline}
        strokeWidth="4"
      />
      <ellipse rx={171} ry={67} fill="#e1e8cc" stroke={outline} strokeWidth="4" />
      <defs>
        <clipPath id={id}>
          <ellipse rx={171} ry={65} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <ellipse rx={154} ry={51} fill="#b9c6ac" />
        {amount > 0 && (
          <g
            transform={`rotate(${-fluidTilt})`}
            data-layer="film-pot-liquid"
            data-amount={amount.toFixed(3)}
          >
            {fluidTilt === 0 ? (
              <>
                <ellipse
                  cy={(1 - amount) * 34}
                  rx={154 * (0.7 + amount * 0.3)}
                  ry={51}
                  fill={COCONUT_MILK}
                />
                <ellipse
                  cy={(1 - amount) * 34}
                  rx={154 * (0.7 + amount * 0.3)}
                  ry={51}
                  fill={PANDAN_MILK}
                  opacity={green}
                />
              </>
            ) : (
              <path
                d={`M-500 ${vesselSurface(FILM_POT_INTERIOR, amount * 0.48, fluidTilt)}H500V500H-500Z`}
                fill={PANDAN_MILK}
              />
            )}
            {green > 0 && stirred < 1 && (
              <path
                d="M-99-16Q-26-46 56-3Q78 20 27 29Q-61 35-79 0Q-68-16-33-3Q13 21 55 6"
                fill="none"
                stroke={LEAF_JUICE}
                strokeWidth={8 + green * 13}
                opacity={green * (1 - stirred) * 0.7}
              />
            )}
            {sugar && (
              <ellipse cx={-20} cy={5} rx={23} ry={9} fill="#fffbe8" opacity={1 - stirred} />
            )}
          </g>
        )}
      </g>
      <path d="M-128-20Q-59-52 76-31" fill="none" stroke="#fffce1" strokeWidth="3" opacity=".65" />
      {heat && (
        <g className="pandan-film-steam" stroke="#fff9df" strokeWidth="3" fill="none" opacity=".65">
          <path d="M-71-79q-16-28 0-51t1-47M72-79q15-29 0-51t-2-41" />
        </g>
      )}
      {burner && (
        <>
          <circle cx={74} cy={166} r={17} fill="#e4c993" stroke={outline} strokeWidth="3" />
          <path d={`M74 155L${heat ? 83 : 74} 166`} stroke="#617547" strokeWidth="3" />
        </>
      )}
    </g>
  );
}
export function FilmGlass({ amount = 0 }: { amount?: number }) {
  const id = useId(),
    surface = 143 - amount * 183;
  return (
    <g pointerEvents="none" data-layer="film-serving-glass">
      <Contact y={174} width={107} />
      <ellipse cy={173} rx={115} ry={23} fill="#438f7c" stroke="#447565" strokeWidth="3" />
      <path d="M88-59Q177-81 158 47Q153 112 78 102" fill="none" stroke="#749480" strokeWidth="15" />
      <path
        d="M-94-85L-76 151Q0 187 78 151L98-85Z"
        fill="#d6e5ce"
        fillOpacity=".44"
        stroke={outline}
        strokeWidth="3.5"
      />
      <defs>
        <clipPath id={id}>
          <path d="M-87-83L-71 147Q0 176 73 147L90-83Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        {amount > 0 && (
          <>
            <path d={`M-100 ${surface}H110V185H-100Z`} fill={PANDAN_MILK} />
            <ellipse cy={surface} rx={90} ry={15} fill="#b2d48e" data-layer="film-glass-surface" />
          </>
        )}
      </g>
      <ellipse cy={-85} rx={96} ry={19} fill="none" stroke={outline} strokeWidth="3.5" />
      <path
        d="M-72-57L-58 142"
        fill="none"
        stroke="#fff9df"
        strokeWidth="6"
        opacity=".8"
        strokeLinecap="round"
      />
    </g>
  );
}
export function FilmStream({
  from,
  to,
  color,
  width = 8,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
  width?: number;
}) {
  return (
    <g pointerEvents="none" data-layer="film-stream">
      <path
        d={`M${from.x} ${from.y}Q${to.x} ${from.y + 25} ${to.x} ${to.y}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <path
        d={`M${from.x - 1} ${from.y + 2}Q${to.x - 1} ${from.y + 30} ${to.x - 1} ${to.y - 3}`}
        fill="none"
        stroke="#fffadc"
        strokeWidth="2"
        opacity=".35"
      />
      <ellipse
        cx={to.x}
        cy={to.y}
        rx={15}
        ry={4}
        stroke="#f4f0d3"
        strokeWidth="2"
        fill="none"
        opacity=".6"
      />
    </g>
  );
}
