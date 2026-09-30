import { TEA_STREAM_THROW } from "./tea-table-setting";
type Point = { x: number; y: number };

export function teaSurface(water: number) {
  return { x: 181, y: 319 - water * 73, rx: 43 + water * 11, ry: 6 + water * 3 };
}

export function TeaLiquid({ water, steeping }: { water: number; steeping: boolean }) {
  const { x, y, rx, ry } = teaSurface(water);
  if (water <= 0) return null;
  return (
    <g data-layer="tea-liquid" className={steeping ? "tea-liquid is-steeping" : "tea-liquid"}>
      <defs>
        <linearGradient id="tea-liquid-body" x1="0" y1="0" x2="0" y2="1">
          <stop className="tea-liquid-light" />
          <stop offset="1" className="tea-liquid-deep" />
        </linearGradient>
        <radialGradient id="tea-liquid-surface">
          <stop stopColor="#fff4cb" stopOpacity=".85" />
          <stop offset="1" stopColor="#e9c876" stopOpacity=".7" />
        </radialGradient>
      </defs>
      {/* A tapered body and complete ellipse follow the glass perspective, with room below its rim. */}
      <path
        d={`M${x - rx} ${y}Q${x} ${y - ry * 2} ${x + rx} ${y}L224 321Q181 338 137 321Z`}
        fill="url(#tea-liquid-body)"
        opacity=".6"
      />
      <ellipse
        data-layer="liquid-surface"
        cx={x}
        cy={y}
        rx={rx}
        ry={ry}
        fill="url(#tea-liquid-surface)"
        stroke="#d0b26b"
        strokeWidth=".7"
        strokeOpacity=".5"
      />
      <path
        d={`M${x - rx + 7} ${y - 1}Q${x} ${y - ry * 1.65} ${x + rx - 7} ${y - 1}`}
        fill="none"
        stroke="#fff9df"
        strokeWidth="1.1"
        opacity=".8"
      />
    </g>
  );
}

export function TeaWaterStream({ spout, water }: { spout: Point; water: number }) {
  const surface = teaSurface(water);
  // The side-facing lip gives the water an outward arc before gravity turns it down.
  const impactX = Math.max(
    surface.x - surface.rx + 7,
    Math.min(surface.x + surface.rx - 7, spout.x - TEA_STREAM_THROW),
  );
  const endY = surface.y;
  const centre = `M${spout.x} ${spout.y}C${spout.x - 14} ${spout.y + 5} ${impactX} ${spout.y + 30} ${impactX} ${endY}`;
  const body = `M${spout.x - 0.5} ${spout.y - 2.8}C${spout.x - 17} ${spout.y + 3} ${impactX - 2} ${spout.y + 30} ${impactX - 2} ${endY}Q${impactX} ${endY + 1.2} ${impactX + 2} ${endY}C${impactX + 2} ${spout.y + 30} ${spout.x - 11} ${spout.y + 8} ${spout.x + 0.5} ${spout.y + 2.8}Z`;
  return (
    <g data-layer="pour-effects" pointerEvents="none">
      <defs>
        <linearGradient id="tea-falling-water" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#b2e2df" stopOpacity=".2" />
          <stop offset=".35" stopColor="#f6fffa" stopOpacity=".82" />
          <stop offset=".65" stopColor="#eefaf1" stopOpacity=".65" />
          <stop offset="1" stopColor="#a6d7d5" stopOpacity=".25" />
        </linearGradient>
        <clipPath id="tea-surface-ripple-clip">
          <ellipse cx={surface.x} cy={endY} rx={surface.rx - 2} ry={surface.ry} />
        </clipPath>
      </defs>
      <g className="tea-stream">
        <path d={body} fill="url(#tea-falling-water)" />
        <path
          className="tea-stream-glints"
          d={centre}
          fill="none"
          stroke="#f6fffc"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeDasharray="11 31 3 19"
          opacity=".5"
        />
      </g>
      <g clipPath="url(#tea-surface-ripple-clip)" data-layer="water-impact" data-impact-x={impactX}>
        <ellipse cx={impactX} cy={endY} rx="2.8" ry="1" fill="#acba98" opacity=".32" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${impactX} ${endY})`}>
            <path
              className="tea-impact-ring"
              style={{ animationDelay: `${i * -0.43}s`, animationDuration: `${1.3 + i * 0.16}s` }}
              d={
                i === 1
                  ? "M-12 0C-10-4 8-4 12-1M9 2C3 4-6 3-9 2"
                  : "M-13 0C-11 4 8 4 13 0M-8-2C-3-4 5-3 8-2"
              }
              fill="none"
              stroke="#fff6d4"
              strokeWidth=".75"
              strokeLinecap="round"
            />
          </g>
        ))}
        <g transform={`translate(${impactX} ${endY})`}>
          <path
            className="tea-impact-shimmer"
            d="M-3 0Q-1-2 2 0M1 1l3-1"
            fill="none"
            stroke="#fffce7"
            strokeWidth=".8"
            strokeLinecap="round"
          />
        </g>
      </g>
    </g>
  );
}

export function TeaSteam() {
  return (
    <g data-layer="tea-steam" pointerEvents="none">
      <defs>
        <linearGradient
          id="tea-vapour-fade"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="158"
          x2="0"
          y2="248"
        >
          <stop stopColor="#fff9e8" stopOpacity="0" />
          <stop offset=".32" stopColor="#fff9e8" stopOpacity=".7" />
          <stop offset=".7" stopColor="#fff9e8" stopOpacity=".48" />
          <stop offset="1" stopColor="#fff9e8" stopOpacity="0" />
        </linearGradient>
        <filter id="tea-vapour-soft" x="-60%" y="-20%" width="220%" height="150%">
          <feGaussianBlur stdDeviation=".75" />
        </filter>
      </defs>
      <g fill="url(#tea-vapour-fade)" filter="url(#tea-vapour-soft)">
        <path
          className="tea-vapour tea-vapour-one"
          d="M163 245C155 232 172 217 165 203S157 181 169 163C161 183 164 191 171 204S161 230 166 245Z"
        />
        <path
          className="tea-vapour tea-vapour-two"
          d="M180 247C174 234 189 220 183 207S175 182 184 164C179 184 181 195 188 207S179 235 183 247Z"
        />
        <path
          className="tea-vapour tea-vapour-three"
          d="M199 244C209 227 191 216 199 201S210 182 202 170C216 184 202 194 204 207S214 231 201 244Z"
        />
      </g>
    </g>
  );
}
