"use client";
import { useId, useLayoutEffect, useRef, type CSSProperties } from "react";

import { getCup, type CupId, type Drink, type Portion } from "@/src/domain/virtual/model";
import { usePourPlayback } from "./use-pour-playback";
import { estimateMix } from "@/src/domain/virtual/estimate";

export function Glass({
  cupId,
  portions,
  materials,
  color,
  opacity,
  appearance = "measuring",
  play = false,
  onFinish,
  initialPortions = [],
  injectionSpace = false,
}: {
  cupId: CupId;
  portions: Portion[];
  materials: Drink[];
  color: string | null;
  opacity: number | null;
  appearance?: "entry" | "measuring";
  play?: boolean;
  onFinish?: () => void;
  initialPortions?: Portion[];
  injectionSpace?: boolean;
}) {
  const id = useId().replaceAll(":", "");
  const svgRef = useRef<SVGSVGElement>(null);

  const cup = getCup(cupId);
  const total = portions.reduce((sum, item) => sum + item.amountMl, 0);
  const motion = usePourPlayback(play, portions, initialPortions, onFinish);
  const visibleTotal = motion.visible.reduce((sum, item) => sum + item.amountMl, 0);
  const liquid = play
    ? estimateMix(
        materials,
        {
          cupId,
          preferences: null,
          portions: motion.visible.map((p) => ({
            ...p,
            amountMl: Math.round(p.amountMl),
          })),
        },
        false,
      )
    : null;
  const displayColor = play ? liquid!.estimatedColor : color;
  const displayOpacity = play ? liquid!.estimatedOpacity : opacity;
  // The entry illustration can taper; calibrated mixing cups retain their constant-section cavity.
  const entry = appearance === "entry";
  const width = entry ? 176 : cup.width;
  const x = (260 - width) / 2;
  const taper = entry ? 17 : 0;
  const footLeft = x + taper;
  const footRight = 260 - footLeft;
  const footWidth = footRight - footLeft;
  const coasterRadius = width / 2 + 11;
  const top = 290 - cup.height;
  const bodyPath = `M${x} ${top} L${footLeft} 284 Q${footLeft} 297 130 299 Q${footRight} 297 ${footRight} 284 L${260 - x} ${top}`;
  const fill = Math.min(1, visibleTotal / cup.capacityMl) * (cup.height - 22);
  const pouring = materials.find((item) => item.id === motion.active?.materialId);
  const flowing = play && motion.phase === "pouring";
  const liquidColor = pouring?.attributes.color ?? color ?? "#abcac4";
  const nozzle = top - 16;
  const ripple = (motion.elapsed % 800) / 800;
  useLayoutEffect(() => {
    const svg = svgRef.current;
    const stage = svg?.closest<HTMLElement>(".scene-stage");
    if (!svg || !stage || svg.closest(".cup-leaving") || typeof svg.getScreenCTM !== "function") {
      return;
    }
    const measure = () => {
      // Scene continuity uses compositor transforms; do not mistake them for a new layout.
      if (stage.dataset.sceneMotion === "true") return;
      const matrix = svg.getScreenCTM();
      if (!matrix || matrix.d <= 0) return;
      const contactY = matrix.f + 304 * matrix.d - stage.getBoundingClientRect().top;
      const target = `${contactY - 34}px`;
      if (stage.style.getPropertyValue("--tabletop-top") !== target)
        stage.style.setProperty("--tabletop-top", target);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    observer.observe(stage);
    stage.addEventListener("animationend", measure);
    stage.addEventListener("scene-motion-end", measure);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      stage.removeEventListener("animationend", measure);
      stage.removeEventListener("scene-motion-end", measure);
      window.removeEventListener("resize", measure);
    };
  }, [injectionSpace]);
  useLayoutEffect(() => {
    if (!play || !svgRef.current) return;
    const svg = svgRef.current;
    const measure = () => {
      const matrix = svg.getScreenCTM();
      if (!matrix || matrix.d <= 0) return;
      // Convert the actual viewport edge to SVG units; a fixed travel distance fails on tall screens.
      const travel = Math.max(0, nozzle + (matrix.f + 24) / matrix.d);
      svg.style.setProperty("--injector-travel", `${travel}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    const stage = svg.closest(".scene-stage");
    if (stage) observer.observe(stage);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [play, nozzle, injectionSpace]);
  return (
    <div className="glass-scene" data-pour-phase={play ? motion.phase : "idle"}>
      <svg
        ref={svgRef}
        viewBox={injectionSpace ? "0 -110 260 450" : "0 0 260 340"}
        preserveAspectRatio="xMidYMax meet"
        role="img"
        aria-label={`${cup.name}，${total} 毫升${color ? "" : "，颜色未知"}`}
        className="mix-glass"
        data-fill={Math.min(1, total / cup.capacityMl)}
        data-visible-ml={Math.round(visibleTotal)}
      >
        <defs>
          <clipPath id={`${id}-inside`}>
            <rect x={x + 8} y={top} width={cup.width - 16} height={cup.height - 8} rx="6" />
          </clipPath>
          <clipPath id={`${id}-body`}>
            <path d={`${bodyPath} Z`} />
          </clipPath>
          <linearGradient id={`${id}-glass`}>
            <stop stopColor="#eafff5" stopOpacity=".68" />
            <stop offset=".12" stopColor="#faffef" stopOpacity=".4" />
            <stop offset=".34" stopColor="#ddfff0" stopOpacity={entry ? ".42" : ".2"} />
            <stop offset=".68" stopColor="#e6fff0" stopOpacity={entry ? ".35" : ".12"} />
            <stop offset=".91" stopColor="#e6fff5" stopOpacity=".46" />
            <stop offset="1" stopColor="#b1e6d9" stopOpacity=".7" />
          </linearGradient>
          <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#eaffee" stopOpacity=".18" />
            <stop offset=".45" stopColor="#d8fff2" stopOpacity=".66" />
            <stop offset="1" stopColor="#fffef2" stopOpacity=".86" />
          </linearGradient>
          <linearGradient id={`${id}-coaster`}>
            <stop stopColor="#259d9d" />
            <stop offset=".46" stopColor="#74d2c3" />
            <stop offset="1" stopColor="#35a6a4" />
          </linearGradient>
          <pattern id={`${id}-unknown`} width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="#cee3df" />
            <path d="M0 12L12 0" stroke="#adcbc5" strokeWidth="2" />
          </pattern>
        </defs>
        <ellipse cx="133" cy="310" rx={coasterRadius + 5} ry="21" fill="#086e70" opacity=".2" />
        <ellipse cx="130" cy="304" rx={coasterRadius} ry="20" fill="#157d83" />
        <ellipse cx="130" cy="297" rx={coasterRadius} ry="21" fill={`url(#${id}-coaster)`} />
        <ellipse cx="130" cy="295" rx={coasterRadius - 7} ry="17" fill="#7bd3c1" opacity=".62" />
        <ellipse cx="130" cy="296" rx={footWidth / 2 + 4} ry="11" fill="#086c70" opacity=".2" />
        <path
          d={bodyPath}
          fill={`url(#${id}-glass)`}
          stroke="#17666c"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <g clipPath={`url(#${id}-inside)`}>
          {fill > 0 && (
            <rect
              x={x + 8}
              y={282 - fill}
              width={cup.width - 16}
              height={fill}
              data-liquid="final"
              fill={displayColor ?? `url(#${id}-unknown)`}
              opacity={displayOpacity ?? 0.8}
            />
          )}
          {flowing && fill > 0 && (
            <path
              className="liquid-plume"
              d={`M127 ${282 - fill} Q110 ${300 - fill} 130 ${310 - fill} Q156 ${323 - fill} 136 282`}
              fill="none"
              stroke={liquidColor}
              strokeWidth="18"
              opacity={0.32 * motion.flow}
            />
          )}
          {fill > 0 && (
            <ellipse
              className="liquid-surface"
              cx="130"
              cy={282 - fill}
              rx={(cup.width - 16) / 2}
              ry={8 + Math.sin(motion.elapsed / 120) * 1.5 * (play ? motion.surfaceEnergy : 0)}
              fill={displayColor ?? "#d2e6e0"}
              stroke="#fff9df"
              strokeWidth="2"
            />
          )}
          {play && motion.surfaceEnergy > 0 && fill > 0 && (
            <g
              className="liquid-ripples"
              fill="none"
              stroke="#fffceb"
              strokeWidth="1.4"
              opacity={motion.surfaceEnergy * (1 - ripple) * 0.8}
            >
              <ellipse cx="130" cy={282 - fill} rx={8 + ripple * 25} ry={2 + ripple * 5} />
              <ellipse cx="130" cy={282 - fill} rx={20 + ripple * 30} ry={4 + ripple * 5} />
            </g>
          )}
        </g>
        <g clipPath={`url(#${id}-body)`}>
          <path
            d={`M${x + 7} ${top + 5} L${footLeft + 8} 281 Q130 302 ${footRight - 6} 282 L${253 - x} ${top + 5}`}
            fill="none"
            stroke="#f4fff4"
            strokeWidth="4"
            opacity=".9"
          />
          <path
            d={`M${x + 16} ${top + 9} L${x + 35} ${top + 13} L${footLeft + 29} 284 Q${footLeft + 21} 291 ${footLeft + 17} 281 Z`}
            fill="#f6fff2"
            opacity=".57"
          />
          <path
            d={`M${x + 46} ${top + 15} L${x + 54} ${top + 16} L${footLeft + 47} 272 L${footLeft + 39} 278 Z`}
            fill="#f6fff2"
            opacity=".3"
          />
          <path
            d={`M${251 - x} ${top + 8} L${241 - x} ${top + 11} Q${footRight - 22} 212 ${footRight - 16} 282 L${footRight - 7} 277 Z`}
            fill="#fafff3"
            opacity=".66"
          />
          {entry && (
            <path
              d={`M${x + 8} 157 Q122 127 ${251 - x} 160 L${footRight - 3} 196 Q128 162 ${footLeft + 3} 197 Z`}
              fill="#eaffed"
              opacity=".18"
            />
          )}
          <path
            d={`M${footLeft + 5} 273 Q130 285 ${footRight - 5} 273 L${footRight - 5} 286 Q130 305 ${footLeft + 5} 286 Z`}
            fill={`url(#${id}-base)`}
          />
        </g>
        <ellipse
          cx="130"
          cy={top}
          rx={width / 2}
          ry={entry ? 13 : 10}
          fill="#dbf3df"
          fillOpacity=".55"
          stroke="#17666c"
          strokeWidth="3.4"
        />
        <ellipse
          cx="130"
          cy={top + 1}
          rx={width / 2 - 5}
          ry={entry ? 10 : 7}
          fill="none"
          stroke="#ffffee"
          strokeWidth="2.5"
          opacity=".95"
        />
        <ellipse
          cx="130"
          cy="274"
          rx={(footWidth - 13) / 2}
          ry="12"
          fill="none"
          stroke="#fbfff0"
          strokeWidth="3.5"
          opacity=".94"
        />
        <path
          d={`M${footLeft + 12} 288 Q130 303 ${footRight - 12} 288`}
          fill="none"
          stroke="#faffef"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {flowing && (
          <g opacity={motion.flow}>
            <path
              className="pour-stream"
              d={`M130 ${nozzle} Q128 ${(nozzle + 282 - fill) / 2} 130 ${282 - fill}`}
              stroke={liquidColor}
              strokeWidth={2 + 7 * motion.flow}
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M128 ${nozzle + 2} L128 ${280 - fill}`}
              stroke="#f8fff4"
              strokeWidth="2"
              opacity=".65"
            />
            <g className="pour-splash" fill={liquidColor}>
              <ellipse
                cx="120"
                cy={273 - fill}
                rx="2"
                ry="4"
                transform={`rotate(-25 120 ${273 - fill})`}
              />
              <ellipse cx="141" cy={276 - fill} rx="2" ry="3" />
            </g>
          </g>
        )}
        {play && !motion.done && (
          <g
            className="drink-injector"
            data-material-id={motion.active?.materialId}
            style={
              {
                "--injector-offset": 1 - motion.extension,
                "--nozzle-y": `${nozzle}px`,
              } as CSSProperties
            }
          >
            <g className="injector-crown">
              <rect
                x="120"
                y="-104"
                width="20"
                height="22"
                rx="5"
                fill="#d6eee0"
                stroke="#17666c"
                strokeWidth="3"
              />
              <rect
                x="111"
                y="-110"
                width="38"
                height="10"
                rx="5"
                fill="#74cbbb"
                stroke="#17666c"
                strokeWidth="3"
              />
            </g>
            <rect
              x="94"
              y="-89"
              width="72"
              height="64"
              rx="15"
              fill="#fffae5"
              stroke="#17666c"
              strokeWidth="3.5"
            />
            <rect
              x="101"
              y="-78"
              width="58"
              height="36"
              rx="10"
              fill={liquidColor}
              stroke="#29968f"
              strokeWidth="2"
            />
            <path
              d="M108 -70 H145"
              stroke="#f9fff0"
              strokeWidth="4"
              strokeLinecap="round"
              opacity=".7"
            />
            <path
              d="M112 -25 H148 L142 -13 H118 Z"
              fill="#74cbbb"
              stroke="#17666c"
              strokeWidth="3"
            />
            <path
              d="M124 -13 V0 H136 V-13"
              fill="#fff7dc"
              stroke="#17666c"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="130" cy="-32" r="3" fill="#17666c" />
          </g>
        )}
        {visibleTotal > 0 && !displayColor && (
          <text
            x="130"
            y={Math.max(top + 48, 265 - fill / 2)}
            textAnchor="middle"
            fill="#315957"
            fontSize="22"
          >
            ?
          </text>
        )}
      </svg>
      {play && (
        <p className="pour-caption" role="status">
          {pouring?.name ?? "调饮完成"}
        </p>
      )}
    </div>
  );
}
