import { useId } from "react";
import { Contact } from "./pandan-art";
import { ICE_WATER_SPOUT, ICE_WATER_INTERIOR, iceWaterSurface } from "./pandan-water-layout";

/** The mouth is on the left, opposite the handle. Water stays level as the glass tilts. */
export function PandanIceWater({
  fill = 0.84,
  tilt = 0,
  lifted = false,
}: {
  fill?: number;
  tilt?: number;
  lifted?: boolean;
}) {
  const id = useId(),
    surface = iceWaterSurface(fill, tilt);
  const a = (tilt * Math.PI) / 180;
  const polygon = ICE_WATER_INTERIOR.map(({ x, y }) => ({
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  }));
  const crossings = polygon.flatMap((p, i) => {
    const q = polygon[(i + 1) % polygon.length],
      y = surface + 7;
    if ((p.y <= y && q.y > y) || (q.y <= y && p.y > y))
      return [p.x + ((y - p.y) * (q.x - p.x)) / (q.y - p.y)];
    return [];
  });
  const left = crossings.length ? Math.min(...crossings) : -35,
    right = crossings.length ? Math.max(...crossings) : 35;
  const iceScale = Math.min(1, Math.max(0.5, (right - left) / 85));
  return (
    <g pointerEvents="none" data-layer="pandan-ice-water" data-fill={fill.toFixed(4)}>
      {!lifted && <Contact y={117} width={87} />}
      <g transform={`rotate(${tilt})`} data-layer="ice-water-body">
        <defs>
          <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2=".2">
            <stop stopColor="#f5f7df" stopOpacity=".64" />
            <stop offset=".42" stopColor="#e5f2e4" stopOpacity=".22" />
            <stop offset="1" stopColor="#abcec1" stopOpacity=".44" />
          </linearGradient>
          <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#d8f0e6" stopOpacity=".84" />
            <stop offset="1" stopColor="#97c5bd" stopOpacity=".85" />
          </linearGradient>
          <clipPath id={`${id}-inside`}>
            <path
              data-layer="ice-water-interior"
              d={`${ICE_WATER_INTERIOR.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ")}Z`}
            />
          </clipPath>
        </defs>
        <path
          d="M67-52C137-66 142-29 135 29C132 72 113 83 74 70"
          fill="none"
          stroke="#68978a"
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d="M70-50C124-57 128-29 123 29C121 59 107 69 75 60"
          fill="none"
          stroke="#e4eee1"
          strokeWidth={6}
          strokeLinecap="round"
        />
        <path
          d="M-68-98Q-84-98-101-106L-104-94Q-89-82-73-79L-74 72Q-72 116 6 118Q78 118 77 74L67-96Q10-117-68-98Z"
          fill={`url(#${id}-glass)`}
          stroke="#628b7e"
          strokeWidth={3.1}
          strokeLinejoin="round"
        />
        <g clipPath={`url(#${id}-inside)`}>
          <g transform={`rotate(${-tilt})`} data-layer="ice-water-level" data-level={surface}>
            <path
              data-layer="ice-water-volume"
              d={`M-220 ${surface}H220V230H-220Z`}
              fill={`url(#${id}-water)`}
            />
            <ellipse cy={surface} rx={172} ry={8} fill="#e5f5eb" opacity={0.55} />
            {[-1, 0, 1].map((n, i) => (
              <g
                key={n}
                transform={`translate(${(left + right) / 2 + n * (right - left) * 0.23} ${surface + 9 + (i % 2) * 8}) scale(${iceScale}) rotate(${n * 12})`}
              >
                <path
                  d="M-13-8L5-14L17-3L-3 4Z"
                  fill="#f9fff4"
                  fillOpacity=".85"
                  stroke="#8fbdaf"
                  strokeWidth={1.2}
                />
                <path
                  d="M-13-8L-3 4L-2 17L-12 6Z"
                  fill="#d0e9df"
                  fillOpacity=".88"
                  stroke="#8fbdaf"
                  strokeWidth={1.2}
                />
                <path
                  d="M-3 4L17-3L16 9L-2 17Z"
                  fill="#effbf0"
                  fillOpacity=".7"
                  stroke="#8fbdaf"
                  strokeWidth={1.2}
                />
                <path
                  d="M-10-6L4-11"
                  fill="none"
                  stroke="#fffef0"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        </g>
        <path
          d="M-57-73L-57 68Q-53 94-20 97"
          fill="none"
          stroke="#fffdee"
          strokeWidth={5.5}
          strokeLinecap="round"
          opacity={0.8}
        />
        <path
          d="M57-65L65 71Q65 98 29 104"
          fill="none"
          stroke="#d5eee0"
          strokeWidth={2.5}
          opacity={0.75}
        />
        <path
          d="M-69-99Q-16-122 64-102Q83-94 65-83Q3-63-67-92L-104-94"
          fill="none"
          stroke="#557f72"
          strokeWidth={3.3}
          strokeLinecap="round"
        />
        <path
          d="M-67-99Q-12-115 60-100"
          fill="none"
          stroke="#f7fae9"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path d="M-56 84Q4 112 61 88" fill="none" stroke="#63958a" strokeWidth={2} opacity={0.55} />
        <circle
          cx={ICE_WATER_SPOUT.x}
          cy={ICE_WATER_SPOUT.y}
          r={0.1}
          fill="transparent"
          data-testid="ice-water-spout"
        />
      </g>
    </g>
  );
}
