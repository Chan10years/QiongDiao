import { useId, type SVGProps } from "react";
import { TeaCup, TeaKettle } from "./tea-art";
import { PANDAN_SPOUT } from "./pandan-layout";
import { getCup } from "@/src/domain/virtual/model";

export function PandanSprite({ name, ...props }: SVGProps<SVGImageElement> & { name: string }) {
  return <image href={`/art/agriculture/pandan/${name}.webp`} pointerEvents="none" {...props} />;
}
export function PandanKettle({ tilted = false }: { coconut?: boolean; tilted?: boolean }) {
  return (
    <g
      className="tea-kettle-tilt"
      style={{
        transform: `translate(${PANDAN_SPOUT.x}px, ${PANDAN_SPOUT.y}px) rotate(${tilted ? -24 : 0}deg) translate(${-PANDAN_SPOUT.x}px, ${-PANDAN_SPOUT.y}px)`,
      }}
    >
      <g transform="scale(1.35)">
        <TeaKettle />
      </g>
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
export function PandanSieve({ front = false }: { front?: boolean }) {
  const id = useId();
  return (
    <g data-layer={front ? "pandan-sieve-front" : "pandan-sieve"}>
      {front && <defs><clipPath id={id}><rect x={267} y={1152} width={320} height={46} /></clipPath></defs>}
      <PandanSprite name="sieve" x={267} y={1068} width={320} height={160} clipPath={front ? `url(#${id})` : undefined} />
    </g>
  );
}

export function PandanFilterStream({ spout }: { spout: { x: number; y: number } }) {
  const d = `M${spout.x} ${spout.y}C${spout.x - 24} ${spout.y + 8} 365 ${spout.y + 45} 365 1130`;
  return (
    <g pointerEvents="none" data-layer="pandan-filter-stream">
      <path d={d} fill="none" stroke="#709f4c" strokeWidth={9} strokeLinecap="round" />
      <path d={d} fill="none" stroke="#dcebb3" strokeWidth={3} opacity={0.8} />
      <path
        className="tea-stream-glints"
        d={d}
        fill="none"
        stroke="#f5f9dc"
        strokeWidth={2}
        strokeDasharray="11 31 3 19"
      />
      <path d="M365 1198V1220" stroke="#a1bc68" strokeWidth={4} strokeLinecap="round" />
      <g transform="translate(365 1130)">
        <ellipse rx={25} ry={7} fill="#8cb759" fillOpacity={.7} />
        <ellipse
          className="tea-impact-ring"
          rx={23}
          ry={6}
          fill="none"
          stroke="#f4f5cf"
          strokeWidth={2}
        />
      </g>
    </g>
  );
}
