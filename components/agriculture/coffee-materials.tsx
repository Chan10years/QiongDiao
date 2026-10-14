import { useId, type ReactNode } from "react";
import { OriginSprite } from "./origin-art";
import { COFFEE_FLOOR_BEANS } from "./coffee-bean-layout";

/** Geometry follows the visible woven floor, rather than the PNG's transparent canvas. */
export function CoffeeTray({
  children,
  tool,
  x = 0,
  y = 0,
  scale = 1,
  water,
}: {
  children?: ReactNode;
  tool?: ReactNode;
  x?: number;
  y?: number;
  scale?: number;
  water?: number;
}) {
  const id = useId();
  const basin = water !== undefined;
  const imageY = basin ? -160 : -130;
  const imageHeight = basin ? 300 : 240;
  return (
    <g
      className="coffee-bamboo-container"
      transform={`translate(${x} ${y}) scale(${scale})`}
      data-layer="coffee-bamboo-container"
    >
      <defs>
        <clipPath id={`${id}-floor`}>
          <ellipse cx={0} cy={-22} rx={151} ry={58} />
        </clipPath>
        <clipPath id={`${id}-front`}>
          <path d={basin ? "M-172 0Q0 106 172 0V130H-172Z" : "M-172 0Q0 86 172 0V100H-172Z"} />
        </clipPath>
      </defs>
      <ellipse cx={-4} cy={52} rx={150} ry={7} fill="#604323" opacity={0.1} pointerEvents="none" />
      <image
        href="/art/agriculture/tea/tray.png"
        x={-180}
        y={imageY}
        width={360}
        height={imageHeight}
        preserveAspectRatio="none"
        pointerEvents="none"
      />
      <g clipPath={`url(#${id}-floor)`} data-layer="coffee-contained-material">
        <ellipse
          cx={0}
          cy={-32}
          rx={151}
          ry={58}
          fill="#72501e"
          opacity={0.08}
          pointerEvents="none"
        />
        {water !== undefined && (
          <>
            <ellipse
              cx={0}
              cy={-22}
              rx={151}
              ry={58}
              fill="#7b6946"
              opacity={0.3}
              pointerEvents="none"
            />
            <ellipse
              cx={0}
              cy={-22}
              rx={151}
              ry={58}
              fill="#bdc5a2"
              opacity={0.45 + water * 0.1}
              pointerEvents="none"
            />
          </>
        )}
        {children}
        {water !== undefined && (
          <g pointerEvents="none">
            <ellipse cx={0} cy={-22} rx={151} ry={58} fill="#d7e7cc" opacity={0.15} />
            <path
              d="M-135-23Q-94-54-44-53M55 23Q103 18 129-2"
              fill="none"
              stroke="#fff4cc"
              strokeWidth={2}
              opacity={0.55}
            />
          </g>
        )}
      </g>
      {tool}
      <image
        href="/art/agriculture/tea/tray.png"
        x={-180}
        y={imageY}
        width={360}
        height={imageHeight}
        preserveAspectRatio="none"
        clipPath={`url(#${id}-front)`}
        pointerEvents="none"
        data-layer="coffee-container-front"
      />
    </g>
  );
}

export function CoffeeSeed({
  x,
  y,
  angle = 0,
  roasted = false,
  husk = false,
  wet = false,
  scale = 1,
  shadow = true,
}: {
  x: number;
  y: number;
  angle?: number;
  roasted?: boolean;
  husk?: boolean;
  wet?: boolean;
  scale?: number;
  shadow?: boolean;
}) {
  const filter = roasted
    ? "sepia(1) saturate(1.5) brightness(.42)"
    : husk
      ? "sepia(.85) saturate(1.7) brightness(.84)"
      : "saturate(.45) brightness(.94)";
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      data-material="coffee-bean"
      pointerEvents="none"
    >
      {shadow && (
        <ellipse cx={-2} cy={5} rx={11} ry={2} fill="#5c3c1d" opacity={wet ? 0.1 : 0.15} />
      )}
      <g
        className="coffee-seed-surface"
        transform={`translate(0 -3) scale(1 .58) rotate(${angle})`}
        style={{ filter }}
      >
        <OriginSprite name="coffee-bean" x={-15} y={-13} width={30} height={26} />
      </g>
      {wet && (
        <path d="M-9-6q6-5 12-2" fill="none" stroke="#fff7d4" strokeWidth={1.2} opacity={0.6} />
      )}
    </g>
  );
}

export function CoffeeBeanPile({
  roasted = false,
  amount = 1,
}: {
  roasted?: boolean;
  amount?: number;
}) {
  return (
    <g>
      {COFFEE_FLOOR_BEANS.slice(0, Math.ceil(amount * COFFEE_FLOOR_BEANS.length)).map((bean) => (
        <CoffeeSeed key={bean.id} {...bean} roasted={roasted} />
      ))}
    </g>
  );
}
