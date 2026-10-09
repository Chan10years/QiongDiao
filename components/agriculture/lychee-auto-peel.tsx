import { useId } from "react";
import { OriginCup, OriginSprite } from "./origin-art";
import {
  LycheeJuicer,
  LycheeJuiceBowl,
  LycheeJuiceFlesh,
  LYCHEE_JUICE_CUP,
} from "./lychee-juice-art";

const art = (name: string) => `/art/agriculture/lychee/${name}.png`;

// All animation coordinates use the same artboard as the following juice scene.
export function LycheeAutoPeel() {
  const seedOpening = useId();
  const cup = LYCHEE_JUICE_CUP;
  return (
    <g className="lychee-auto-peel" pointerEvents="none" data-testid="lychee-auto-peel">
      <g className="lychee-next-machine">
        <ellipse cx={509} cy={1217} rx={152} ry={22} fill="#814516" opacity={0.18} />
        <LycheeJuicer />
      </g>
      <g className="lychee-next-cup">
        <ellipse cx={183} cy={1249} rx={87} ry={15} fill="#814516" opacity={0.18} />
        <g transform={`translate(${cup.x} ${cup.y}) scale(${cup.scale})`}>
          <OriginCup fill={0} />
        </g>
      </g>
      <g className="lychee-next-bowl">
        <g transform="translate(400 1430) scale(1.55)">
          <ellipse cy={68} rx={95} ry={12} fill="#814516" opacity={0.18} />
          <LycheeJuiceBowl />
          <LycheeJuiceFlesh />
        </g>
      </g>
      <g className="lychee-auto-fruit">
        <defs>
          {/* The curved near lip hides the seed until it rises through the opening. */}
          <clipPath id={seedOpening}>
            <path d="M-300-300H300V-80H30V-42Q0-28-30-42V-80H-300Z" />
          </clipPath>
        </defs>
        <image
          className="lychee-auto-whole"
          href={art("peel-fruit-v4")}
          x={-93.5}
          y={-93.5}
          width={187}
          height={187}
        />
        <image
          className="lychee-auto-flesh"
          href={art("peel-flesh-v5")}
          x={-105}
          y={-110}
          width={210}
          height={210}
        />
        {(["left", "right"] as const).map((side) => (
          <g key={side} className={`lychee-auto-shell-${side}`}>
            <svg
              x={side === "left" ? -80 : -4}
              y={-79}
              width={side === "left" ? 88 : 80}
              height={158}
              viewBox={side === "left" ? "284 78 636 1105" : "418 61 586 1133"}
            >
              <image href={art(`peel-${side}-v3`)} width={1254} height={1254} />
            </svg>
          </g>
        ))}
        <g clipPath={`url(#${seedOpening})`}>
          <g className="lychee-auto-seed">
            <OriginSprite name="lychee-seed" x={-16} y={-22} width={32} height={44} />
          </g>
        </g>
      </g>
      {/* The near rim occludes the falling flesh as it enters the bowl. */}
      <g className="lychee-next-bowl">
        <g transform="translate(400 1430) scale(1.55)">
          <LycheeJuiceFlesh front />
          <LycheeJuiceBowl front />
        </g>
      </g>
    </g>
  );
}
