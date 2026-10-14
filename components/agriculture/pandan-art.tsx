import { useId, type ReactNode } from "react";

export const PANDAN_GREEN = "#74a957";
export const COCONUT_WHITE = "#f4efd9";
export const MILK_GREEN = "#c5d995";

export function Contact({ y = 70, width = 120 }: { y?: number; width?: number }) {
  const id = useId();
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#68482c" stopOpacity=".3" />
          <stop offset="1" stopColor="#68482c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={12} cy={y + 4} rx={width} ry={14} fill={`url(#${id})`} />
      <ellipse cy={y} rx={width * 0.72} ry={3} fill="#715032" opacity=".19" />
    </g>
  );
}

/** Long, folded blades share one attachment point, so picking is visibly part of the plant. */
export function PandanLeaf({ bend = 0 }: { bend?: number }) {
  const id = useId();
  return (
    <g transform={`rotate(${bend})`} pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#28794b" />
          <stop offset=".48" stopColor="#76b84b" />
          <stop offset=".53" stopColor="#b0cf64" />
          <stop offset="1" stopColor="#378f52" />
        </linearGradient>
      </defs>
      <path
        d="M0 100Q-41-17 30-238Q13-75 17 25Q12 69 0 100Z"
        fill={`url(#${id})`}
        stroke="#39754a"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M0 98Q0-83 30-238" fill="none" stroke="#c8dc84" strokeWidth="2" opacity=".75" />
    </g>
  );
}
export function PandanPlant({ picked = 0 }: { picked?: number }) {
  return (
    <g pointerEvents="none">
      <Contact y={260} width={200} />
      <g transform="translate(0 150)">
        {[-85, -68, -52, -35, -18, 0, 15, 32, 47, 62, 78].map((angle, i) => (
          <g
            key={angle}
            transform={`rotate(${angle}) scale(${0.82 + (i % 3) * 0.12} ${1.05 + (i % 4) * 0.15})`}
          >
            <PandanLeaf />
          </g>
        ))}
        {[-26, 8, 36].slice(Math.min(3, Math.floor(picked * 3))).map((angle) => (
          <g key={angle} transform={`rotate(${angle}) scale(1 1.25)`}>
            <PandanLeaf />
          </g>
        ))}
      </g>
      <path d="M-16 226L-12 265L13 265L20 222" fill="#857643" stroke="#5d6e3e" strokeWidth="3" />
    </g>
  );
}

export function LeafSegments({ count = 18, whole = false }: { count?: number; whole?: boolean }) {
  return (
    <g pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <g
          key={i}
          transform={
            whole
              ? `translate(${((i % 3) - 1) * 33} ${Math.floor(i / 3) * 16 - 12}) rotate(${Math.sin(i * 7) * 9})`
              : `translate(${((i % 6) - 2.5) * 35 + Math.sin(i * 3) * 9} ${Math.floor(i / 6) * 21 - 22}) rotate(${Math.sin(i * 7) * 38})`
          }
        >
          <ellipse cy={8} rx={whole ? 59 : 16} ry={5} fill="#536b3c" opacity=".17" />
          <path
            d={whole ? "M-65 0Q-10-12 67-5L70 10Q-7 18-65 9Z" : "M-15-7L16-5L13 8L-16 7Z"}
            fill={i % 3 ? "#619d4b" : "#8db858"}
            stroke="#417947"
            strokeWidth="1.5"
          />
          <path d={whole ? "M-63 4L66 2" : "M-14 0L15 1"} stroke="#bad38a" strokeWidth="1.3" />
        </g>
      ))}
    </g>
  );
}

export function Coconut({
  open = false,
  split = 0,
  meat = 1,
  hole = false,
}: {
  open?: boolean;
  split?: number;
  meat?: number;
  hole?: boolean;
}) {
  const id = useId();
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".9" y2="1">
          <stop stopColor="#c19460" />
          <stop offset=".5" stopColor="#936340" />
          <stop offset="1" stopColor="#704c36" />
        </linearGradient>
      </defs>
      {open ? (
        <>
          {[-1, 1].map((side) => (
            <g
              key={side}
              transform={`translate(${side * (65 + split * 20)} ${side > 0 ? 22 : 0}) rotate(${side * 12})`}
            >
              <path
                d="M-85-20Q-85 92 0 96Q84 87 86-20Z"
                fill={`url(#${id})`}
                stroke="#684a32"
                strokeWidth="3"
              />
              <ellipse cy={-20} rx={85} ry={49} fill="#69472e" stroke="#a1764b" strokeWidth="6" />
              <ellipse cy={-19} rx={73} ry={39} fill="#a47852" />
              <ellipse cy={-19} rx={73} ry={39} fill="#faf3da" opacity={meat} />
              <ellipse cy={-13} rx={55} ry={27} fill="#ad9a73" opacity={meat} />
              <path
                d="M-69-26Q0-74 72-26"
                fill="none"
                stroke="#fffbea"
                strokeWidth="7"
                opacity={meat}
              />
            </g>
          ))}
        </>
      ) : (
        <>
          <path
            d="M-103 5Q-112-75-36-98Q59-113 100-36Q131 48 56 99Q-22 143-80 78Q-103 44-103 5Z"
            fill={`url(#${id})`}
            stroke="#735037"
            strokeWidth="3"
          />
          {[-64, -31, 5, 38, 70].map((x, i) => (
            <path
              key={x}
              d={`M${x - 15} -75Q${x + 30} 10 ${x - 8} 80`}
              stroke={i % 2 ? "#d3ab77" : "#705137"}
              strokeWidth="2"
              fill="none"
              opacity=".5"
            />
          ))}
          <g transform="translate(23 -74) rotate(20)">
            <ellipse rx={10} ry={7} fill="#694a32" />
            <ellipse cx={-28} cy={8} rx={8} ry={6} fill="#725039" />
            <ellipse cx={11} cy={20} rx={8} ry={6} fill="#725039" />
            {hole && <ellipse rx={8} ry={6} fill="#3d372a" />}
          </g>
          {split > 0 && (
            <path
              d={`M-94 0L-58-12L-30 8L4-8L29 10L62-4L105 9`}
              stroke="#3c3225"
              strokeWidth={2 + split * 4}
              fill="none"
            />
          )}
        </>
      )}
    </g>
  );
}
export function CoconutPieces({
  count = 15,
  skin = 0,
  cut = true,
}: {
  count?: number;
  skin?: number;
  cut?: boolean;
}) {
  return (
    <g pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <g
          key={i}
          transform={`translate(${((i % 5) - 2) * 41 + Math.sin(i * 5) * 9} ${Math.floor(i / 5) * 26 - 25}) rotate(${Math.sin(i * 2) * 30})`}
        >
          <ellipse cy={12} rx={cut ? 21 : 47} ry={5} fill="#77593f" opacity=".14" />
          <path
            d={cut ? "M-17-10Q0-16 20-7L16 14L-19 11Z" : "M-40-10Q0-40 45-7L37 16Q0 3-35 16Z"}
            fill="#fff5dc"
            stroke="#b6ad89"
            strokeWidth="1.5"
          />
          <path
            d={cut ? "M-19 9L16 12L14 17L-18 14Z" : "M-35 16Q0 3 37 16L36 23Q0 12-32 22Z"}
            fill="#8b6040"
            opacity={skin}
          />
        </g>
      ))}
    </g>
  );
}
export function Board({ children }: { children?: ReactNode }) {
  return (
    <g>
      <Contact y={72} width={230} />
      <path
        d="M-204-81L183-91Q215-91 217-68L224 62Q224 79 198 83L-191 95Q-220 95-221 69L-228-52Q-230-79-204-81Z"
        fill="#d3a46b"
        stroke="#997348"
        strokeWidth="3"
      />
      <path d="M-205-68L197-78L205 64L-203 79Z" fill="#e6c58b" stroke="#c6a370" strokeWidth="2" />
      {[-35, 5, 45].map((y) => (
        <path
          key={y}
          d={`M-186 ${y}Q-40 ${y - 7} 178 ${y - 3}`}
          stroke="#c19b64"
          fill="none"
          opacity=".45"
          strokeWidth="2"
        />
      ))}
      {children}
    </g>
  );
}

export function Blender({
  progress = 0,
  water = 0,
  green = true,
  loaded = true,
  running = false,
  open = false,
}: {
  progress?: number;
  water?: number;
  green?: boolean;
  loaded?: boolean;
  running?: boolean;
  open?: boolean;
}) {
  const id = useId();
  return (
    <g data-layer="pandan-blender">
      <Contact y={300} width={120} />
      <defs>
        <clipPath id={id}>
          <path d="M-93-97L-66 196Q0 212 66 196L93-97Z" />
        </clipPath>
      </defs>
      <path d="M82-55Q155-76 148 54Q146 129 76 116" fill="none" stroke="#517b73" strokeWidth="16" />
      <path d="M82-55Q141-70 136 48Q136 108 76 104" fill="none" stroke="#d7e9d7" strokeWidth="8" />
      <path
        d="M-96-110L-70 205Q0 233 70 205L96-110Z"
        fill="#e5f0d7"
        fillOpacity=".55"
        stroke="#668b7a"
        strokeWidth="4"
      />
      <g clipPath={`url(#${id})`}>
        {water > 0 && (
          <g data-layer="pandan-blender-liquid" data-water={water.toFixed(4)}>
            <path
              d={`M-100 ${180 - water * 220}H100V216H-100Z`}
              fill={`rgb(${[167, 207, 205].map((v, i) => Math.round(v + ((green ? [116, 169, 87] : [244, 239, 217])[i] - v) * progress)).join(",")})`}
              opacity={0.72 + progress * 0.23}
            />
            <ellipse
              data-layer="pandan-blender-surface"
              cy={180 - water * 220}
              rx={87}
              ry={18}
              fill={`rgb(${[211, 235, 226].map((v, i) => Math.round(v + ((green ? [180, 208, 126] : [255, 249, 232])[i] - v) * progress)).join(",")})`}
            />
            <path
              d={`M-64 ${177 - water * 220}Q0 ${160 - water * 220} 64 ${177 - water * 220}`}
              stroke="#f7fae9"
              strokeWidth={2.5}
              fill="none"
              opacity={0.65}
            />
          </g>
        )}
        {loaded && progress < 1 && (
          <g
            className={running ? "pandan-blender-material is-running" : "pandan-blender-material"}
            opacity={1 - progress}
          >
            {green ? (
              <g transform="translate(0 145) scale(.67)">
                <LeafSegments />
              </g>
            ) : (
              <g transform="translate(0 140) scale(.68)">
                <CoconutPieces />
              </g>
            )}
          </g>
        )}
        {running && (
          <g className="pandan-vortex">
            <ellipse
              cy={30}
              rx={70}
              ry={16}
              fill="none"
              stroke="#fffadf"
              strokeWidth="4"
              opacity=".55"
            />
            <path
              d="M-60 43Q65 20 46 70Q-34 121 30 158"
              stroke="#f4f4cf"
              strokeWidth="6"
              fill="none"
              opacity=".4"
            />
          </g>
        )}
      </g>
      <path
        d="M-66-94L-52 180"
        stroke="#fffdeb"
        strokeWidth="8"
        opacity=".65"
        strokeLinecap="round"
      />
      {!open && (
        <path
          d="M-108-116Q0-140 108-116L106-94Q0-73-106-94Z"
          fill="#dcbd82"
          stroke="#92784f"
          strokeWidth="3"
        />
      )}
      <ellipse
        cy={-116}
        rx={open ? 96 : 108}
        ry={open ? 18 : 21}
        fill={open ? "#d6e4cb" : "#f0d9a6"}
        stroke="#92784f"
        strokeWidth="3"
      />
      <path
        d="M-79 213Q0 233 79 213L100 293Q0 316-100 293Z"
        fill="#43877c"
        stroke="#3a6d64"
        strokeWidth="4"
      />
      <path d="M-53 232L-43 280" stroke="#8fb9a0" strokeWidth="7" strokeLinecap="round" />
      <ellipse
        cy={245}
        rx={23}
        ry={20}
        fill={running ? "#e7c67a" : "#eee0b3"}
        stroke="#716b44"
        strokeWidth="3"
      />
      <path
        d="M0 234V246M-10 241A13 13 0 1 0 10 241"
        fill="none"
        stroke="#54785e"
        strokeWidth="3"
      />
    </g>
  );
}

export function Jug({
  fill = 1,
  color = PANDAN_GREEN,
  lid = false,
  lifted = false,
}: {
  fill?: number;
  color?: string;
  lid?: boolean;
  lifted?: boolean;
}) {
  const id = useId();
  const surface = 82 - Math.max(0, Math.min(1, fill)) * 145;
  return (
    <g data-layer="pandan-jug">
      {!lifted && <Contact y={105} width={80} />}
      <defs>
        <clipPath id={id}>
          <path d="M-59-94L-68 80Q0 113 69 80L61-88L78-103L52-107Z" />
        </clipPath>
      </defs>
      <path d="M60-45Q125-68 118 26Q119 79 67 65" fill="none" stroke="#779689" strokeWidth="11" />
      <path d="M60-45Q109-63 107 22Q110 62 67 55" fill="none" stroke="#ebefda" strokeWidth="5" />
      <path
        d="M-62-97L-73 82Q0 122 75 82L65-86L80-108L45-112Z"
        fill="#e8edd7"
        fillOpacity=".52"
        stroke="#728d7b"
        strokeWidth="3"
      />
      <g clipPath={`url(#${id})`}>
        {fill > 0 && (
          <>
            <path d={`M-80 ${surface}H90V112H-80Z`} fill={color} />
            <ellipse cy={surface} rx={73} ry={18} fill="#fcf6d7" opacity=".25" />
          </>
        )}
      </g>
      <path
        d="M-48-75L-51 70"
        stroke="#fffbed"
        strokeWidth="7"
        opacity=".68"
        strokeLinecap="round"
      />
      <ellipse
        cy={-101}
        rx={61}
        ry={17}
        fill={lid ? "#dbba7a" : "#e5edd6"}
        fillOpacity={lid ? 1 : 0.4}
        stroke="#728d7b"
        strokeWidth="3"
      />
      {lid && (
        <path d="M-28-111V-127Q0-139 28-127V-111" fill="#e1c38a" stroke="#8f7957" strokeWidth="3" />
      )}
      <circle
        data-testid="pandan-jug-spout"
        cx={80}
        cy={-108}
        r={1}
        fill="none"
        pointerEvents="none"
      />
    </g>
  );
}

export function Bag({ squeeze = 0, green = true }: { squeeze?: number; green?: boolean }) {
  return (
    <g
      data-layer="pandan-filter-bag"
      transform={`scale(${1 - squeeze * 0.17} ${1 + squeeze * 0.07})`}
    >
      <path
        d="M-48-78Q0-50 48-78L86 67Q92 140 0 150Q-92 140-86 67Z"
        fill="#efe2bd"
        stroke="#aa9570"
        strokeWidth="3"
      />
      <path
        d="M-30-53Q-65 90-17 136M32-52Q64 73 22 133M0-50V141"
        fill="none"
        stroke="#c6b589"
        strokeWidth="3"
      />
      <path
        d="M-64 53Q0 68 65 53L60 101Q0 129-60 101Z"
        fill={green ? "#6f9b55" : "#d3c6a0"}
        opacity=".22"
      />
      <path d="M-50-75Q0-101 50-75" fill="none" stroke="#947a50" strokeWidth="8" />
      <path
        d="M-22-70L-15-108M20-72L26-110"
        stroke="#cab58b"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  );
}

export function Pot({
  green = 1,
  heat = false,
  stirred = false,
  sugar = false,
  empty = false,
}: {
  green?: number;
  heat?: boolean;
  stirred?: boolean;
  sugar?: boolean;
  empty?: boolean;
}) {
  return (
    <g data-layer="pandan-pot">
      <Contact y={204} width={155} />
      <path
        d="M-156 150L154 150L178 193Q0 230-178 193Z"
        fill="#49897b"
        stroke="#3d7064"
        strokeWidth="4"
      />
      <ellipse cy={157} rx={145} ry={35} fill="#e4d3ab" stroke="#776f50" strokeWidth="3" />
      {heat && (
        <g className="pandan-gentle-heat" fill="#e8b96b">
          <path d="M-69 140Q-94 115-68 94Q-56 111-60 129Q-48 102-39 90Q-24 133-42 141Z" />
          <path d="M50 145Q26 122 46 102Q65 115 58 131Q74 109 77 101Q95 131 80 144Z" />
        </g>
      )}
      <g transform="translate(0 25)">
        <path
          d="M-154-7L-135 97Q0 167 135 97L155-7Z"
          fill="#d8e1ce"
          stroke="#678b7a"
          strokeWidth="4"
        />
        <path
          d="M-143 19L-192 10Q-215 16-198 46L-142 59M144 18L192 9Q213 17 198 45L145 58"
          fill="#6a9c87"
          stroke="#557f6a"
          strokeWidth="4"
        />
        <ellipse cy={-7} rx={153} ry={67} fill="#e9efd7" stroke="#678b7a" strokeWidth="4" />
        <ellipse
          cy={-7}
          rx={136}
          ry={52}
          fill={empty ? "#bccdb8" : green ? MILK_GREEN : COCONUT_WHITE}
        />
        {green > 0 && green < 1 && (
          <ellipse
            cx={-44}
            cy={-10}
            rx={30 + green * 76}
            ry={12 + green * 20}
            fill={PANDAN_GREEN}
            opacity={0.75 - green * 0.3}
          />
        )}
        <path
          d="M-120-19Q-41-50 105-24"
          fill="none"
          stroke="#fcf7dc"
          strokeWidth="4"
          opacity=".55"
        />
        {sugar && (
          <g opacity={stirred ? 0 : 1}>
            <ellipse cx={18} cy={-3} rx={24} ry={10} fill="#fff9e8" />
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={-15 + i * 14} cy={7 + (i % 2) * 10} r={3} fill="#fff9e8" />
            ))}
          </g>
        )}
        {heat && (
          <g
            className="pandan-warm-steam"
            fill="none"
            stroke="#fff9e9"
            strokeWidth="4"
            opacity=".65"
          >
            <path d="M-60-80Q-77-105-60-129T-57-174M23-85Q43-111 25-144" />
          </g>
        )}
      </g>
      <circle cx={45} cy={181} r={19} fill="#eed3a0" stroke="#687851" strokeWidth="3" />
      <path d="M45 170V182" stroke="#61774b" strokeWidth="3" />
    </g>
  );
}

export function Tool({
  kind,
  moving = false,
}: {
  kind: "knife" | "spoon" | "hammer";
  moving?: boolean;
}) {
  return (
    <g className={moving ? `pandan-tool-art is-${kind}` : "pandan-tool-art"} pointerEvents="none">
      {kind === "knife" ? (
        <>
          <path
            d="M-9-95L24-110L25 5Q-13 16-18 0Z"
            fill="#e0e6d4"
            stroke="#788676"
            strokeWidth="3"
          />
          <path d="M-6 3H24L26 81Q10 97-6 81Z" fill="#a37950" stroke="#78623f" strokeWidth="3" />
          <circle cx={10} cy={34} r={3} fill="#e7d3a5" />
        </>
      ) : kind === "hammer" ? (
        <>
          <path d="M-9-13H9V110Q0 126-9 110Z" fill="#b18a55" stroke="#806744" strokeWidth="3" />
          <rect
            x={-48}
            y={-48}
            width={100}
            height={45}
            rx={12}
            fill="#a49b7e"
            stroke="#6f7664"
            strokeWidth="3"
          />
          <path d="M-32-37H34" stroke="#ddd5b6" strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path
            d="M-4 26L-11 128Q0 145 10 128L5 25Z"
            fill="#b48d5b"
            stroke="#8b734a"
            strokeWidth="3"
          />
          <ellipse rx={23} ry={33} fill="#e6d1a2" stroke="#8b734a" strokeWidth="3" />
          <path
            d="M-12-16Q3-32 12-11"
            fill="none"
            stroke="#f9edcc"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

export { PandanIceWater as IceWater } from "./pandan-ice-water";
export function Stream({
  from,
  to,
  color,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
}) {
  return (
    <g pointerEvents="none" data-layer="pandan-stream">
      <path
        d={`M${from.x} ${from.y}Q${to.x} ${from.y + 20} ${to.x} ${to.y}`}
        fill="none"
        stroke={color}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        className="pandan-stream-glints"
        d={`M${from.x + 1} ${from.y}Q${to.x + 2} ${from.y + 20} ${to.x + 2} ${to.y}`}
        fill="none"
        stroke="#fffde5"
        strokeWidth="2"
        strokeDasharray="12 19"
        opacity=".55"
      />
      <ellipse
        cx={to.x}
        cy={to.y}
        rx={17}
        ry={5}
        fill="none"
        stroke="#fffce6"
        opacity=".5"
        strokeWidth="2"
      />
    </g>
  );
}
export function Fridge({ open = true }: { open?: boolean }) {
  return (
    <g>
      <Contact y={240} width={130} />
      <path
        d="M-119-203Q-120-225-95-225H95Q119-224 119-203V226H-119Z"
        fill="#d8e3cc"
        stroke="#668776"
        strokeWidth="4"
      />
      <rect
        x={-96}
        y={-192}
        width={192}
        height={382}
        rx={7}
        fill="#799d88"
        stroke="#b4c4a0"
        strokeWidth="7"
      />
      <path d="M-86-57H86M-86 103H86" stroke="#e8e6c6" strokeWidth="7" />
      <g
        transform={open ? "translate(110 0) skewY(-10) scale(.65 1)" : undefined}
        style={{ transition: "transform 850ms ease-in-out" }}
      >
        <path
          d="M-119-203Q-120-225-95-225H95Q119-224 119-203V226H-119Z"
          fill="#dbe6ce"
          stroke="#668776"
          strokeWidth="4"
        />
        <path d="M-117-74H117" stroke="#668776" strokeWidth="4" />
        <path d="M-84-130V-91M-84-28V60" stroke="#708f79" strokeWidth="10" strokeLinecap="round" />
        <path d="M-50-189H65" stroke="#f9f4d7" strokeWidth="7" strokeLinecap="round" />
      </g>
    </g>
  );
}
