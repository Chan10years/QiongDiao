import { useId, type SVGProps } from "react";
import { TeaCup, TeaKettle } from "./tea-art";
import { PANDAN_SPOUT } from "./pandan-layout";
import { getCup } from "@/src/domain/virtual/model";

export function PandanSprite({ name, ...props }: SVGProps<SVGImageElement> & { name: string }) {
  return <image href={`/art/agriculture/pandan/${name}.webp`} pointerEvents="none" {...props} />;
}
export function PandanKettle({
  coconut = false,
  tilted = false,
}: {
  coconut?: boolean;
  tilted?: boolean;
}) {
  return (
    <g transform={`rotate(${tilted ? -24 : 0} ${PANDAN_SPOUT.x} ${PANDAN_SPOUT.y})`}>
      <g transform="scale(1.35)">
        <TeaKettle />
      </g>
      <ellipse
        cx={8}
        cy={-24}
        rx={40}
        ry={27}
        fill={coconut ? "#fff5dc" : "#70a74d"}
        stroke="#377c70"
        strokeWidth={3}
      />
      <text x={8} y={-16} textAnchor="middle" fontSize={22} fill={coconut ? "#5b6550" : "white"}>
        {coconut ? "椰奶" : "斑兰"}
      </text>
    </g>
  );
}
export function PandanCup({
  ml,
  coconutMl = 0,
  filtering = false,
  pouring = false,
  streamX = 365,
  marks = false,
}: {
  ml: number;
  coconutMl?: number;
  filtering?: boolean;
  pouring?: boolean;
  streamX?: number;
  marks?: boolean;
}) {
  const id = useId();
  if (marks)
    return <PandanMixCup ml={ml} coconutMl={coconutMl} pouring={pouring} streamX={streamX} />;
  const rim = filtering ? 1260 : 1190;
  const scale = 2.1;
  const tx = 365 - 181 * scale,
    ty = rim - 218 * scale;
  const y = 321 - (ml / 300) * 90;
  const color =
    coconutMl > 0
      ? `rgb(${Math.round(118 + (137 * coconutMl) / Math.max(ml, 1))}, ${Math.round(167 + (79 * coconutMl) / Math.max(ml, 1))}, ${Math.round(78 + (145 * coconutMl) / Math.max(ml, 1))})`
      : "#76a74e";
  return (
    <g data-layer="pandan-cup" transform={`translate(${tx} ${ty}) scale(${scale})`}>
      <defs>
        <clipPath id={id}>
          <path d="M126 218Q181 198 237 218L224 321Q181 338 137 321Z" />
        </clipPath>
      </defs>
      <TeaCup />
      <g clipPath={`url(#${id})`}>
        {ml > 0 && (
          <g data-layer="pandan-liquid">
            <path
              d={`M124 ${y}Q181 ${y - 20} 238 ${y}L224 321Q181 338 137 321Z`}
              fill={color}
              opacity={0.94}
            />
            <ellipse
              cx={181}
              cy={y}
              rx={43 + (ml / 300) * 12}
              ry={9}
              fill={color}
              stroke="#e4efb9"
              strokeWidth={1.5}
            />
          </g>
        )}
        {pouring && (
          <path
            d={`M${(streamX - tx) / scale} 207Q181 248 181 ${y}`}
            fill="none"
            stroke={coconutMl > 0 ? "#fff6df" : "#90bb61"}
            strokeWidth={4}
          />
        )}
      </g>
      <TeaCup front />
    </g>
  );
}
function PandanMixCup({
  ml,
  coconutMl,
  pouring,
  streamX,
}: {
  ml: number;
  coconutMl: number;
  pouring: boolean;
  streamX: number;
}) {
  const id = useId(),
    cup = getCup("straight_300");
  // Match the workbench's constant-section 300 ml cavity and volume calibration.
  const x = (260 - cup.width) / 2,
    top = 290 - cup.height,
    scale = 1.2,
    tx = 365 - 130 * scale,
    ty = 1190 - top * scale;
  const fill = Math.min(1, ml / cup.capacityMl) * (cup.height - 22),
    y = 282 - fill;
  const body = `M${x} ${top}V284Q${x} 297 130 299Q${260 - x} 297 ${260 - x} 284V${top}`;
  const ratio = coconutMl / Math.max(ml, 1),
    color = `rgb(${Math.round(118 + 137 * ratio)},${Math.round(167 + 79 * ratio)},${Math.round(78 + 145 * ratio)})`;
  return (
    <g
      transform={`translate(${tx} ${ty}) scale(${scale})`}
      data-layer="pandan-cup"
      data-cup-id={cup.id}
    >
      <defs>
        <clipPath id={id}>
          <rect x={x + 8} y={top} width={cup.width - 16} height={cup.height - 8} rx={6} />
        </clipPath>
        <linearGradient id={`${id}-glass`}>
          <stop stopColor="#eafff5" stopOpacity=".6" />
          <stop offset=".5" stopColor="#e6fff0" stopOpacity=".12" />
          <stop offset="1" stopColor="#b1e6d9" stopOpacity=".7" />
        </linearGradient>
      </defs>
      <ellipse cx={130} cy={304} rx={cup.width / 2 + 11} ry={20} fill="#157d83" />
      <ellipse cx={130} cy={297} rx={cup.width / 2 + 11} ry={20} fill="#74d2c3" />
      <path d={body} fill={`url(#${id}-glass)`} stroke="#17666c" strokeWidth={3.4} />
      <g clipPath={`url(#${id})`}>
        {ml > 0 && (
          <g data-layer="pandan-liquid">
            <rect
              x={x + 8}
              y={y}
              width={cup.width - 16}
              height={fill}
              fill={color}
              opacity={0.94}
            />
            <ellipse
              cx={130}
              cy={y}
              rx={(cup.width - 16) / 2}
              ry={8}
              fill={color}
              stroke="#fff9df"
              strokeWidth={2}
            />
          </g>
        )}
        {pouring && (
          <path
            d={`M${(streamX - tx) / scale} ${top - 4}Q130 ${(top + y) / 2} 130 ${y}`}
            fill="none"
            stroke={coconutMl > 0 ? "#fff6df" : "#90bb61"}
            strokeWidth={7}
          />
        )}
      </g>
      <g data-layer="pandan-cup-front" fill="none" stroke="#f4fff4">
        <path d={`M${x + 7} ${top + 5}V281Q130 302 ${253 - x} 282V${top + 5}`} strokeWidth={4} />
        <path
          d={`M${x + 20} ${top + 12}V276M${240 - x} ${top + 12}V276`}
          opacity={0.5}
          strokeWidth={10}
        />
      </g>
      <ellipse
        cx={130}
        cy={top}
        rx={cup.width / 2}
        ry={10}
        fill="#dbf3df"
        fillOpacity={0.3}
        stroke="#17666c"
        strokeWidth={3.4}
      />
      <ellipse
        cx={130}
        cy={top + 1}
        rx={cup.width / 2 - 5}
        ry={7}
        fill="none"
        stroke="#ffffee"
        strokeWidth={2.5}
      />
      {[120, 240].map((amount) => (
        <g key={amount} data-target-ml={amount}>
          <path
            d={`M${250 - x} ${282 - (amount / cup.capacityMl) * (cup.height - 22)}h20`}
            stroke="#497d65"
            strokeWidth={2}
          />
          <text
            x={276 - x}
            y={287 - (amount / cup.capacityMl) * (cup.height - 22)}
            fontSize={19}
            fill="#285c57"
          >
            {amount} ml
          </text>
        </g>
      ))}
    </g>
  );
}
export function PandanSieve() {
  return (
    <g data-layer="pandan-sieve" transform="translate(365 1150)">
      <path
        d="M-108 0Q-86 88 0 95Q86 88 108 0"
        fill="#e6ebcf"
        fillOpacity={0.9}
        stroke="#437d70"
        strokeWidth={6}
      />
      {[-60, -30, 0, 30, 60].map((x) => (
        <path key={x} d={`M${x} -8L${x * 0.6} 72`} stroke="#9da887" strokeWidth={3} />
      ))}
      <path d="M-75 28Q0 48 75 28M-50 60Q0 76 50 60" fill="none" stroke="#9da887" strokeWidth={3} />
      <ellipse rx={110} ry={25} fill="#dae6ba" fillOpacity={0.5} stroke="#3c7766" strokeWidth={7} />
      <path d="M108 0h80" stroke="#3c7766" strokeWidth={14} strokeLinecap="round" />
    </g>
  );
}
