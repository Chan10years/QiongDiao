import { useId, type ReactNode } from "react";
import { TeaCup } from "./tea-art";

export function OriginSprite({
  name,
  x,
  y,
  width,
  height = width,
  className,
}: {
  name: string;
  x: number;
  y: number;
  width: number;
  height?: number;
  className?: string;
}) {
  const spriteId = useId();
  if (name === "coffee-cherry") {
    // Normalize the generated sprite's transparent padding so stems, shadows and hit areas align.
    return (
      <svg
        x={x}
        y={y}
        width={width}
        height={height}
        viewBox="108 250 800 1040"
        className={className}
        pointerEvents="none"
      >
        <defs>
          <clipPath id={`${spriteId}-cherry`}>
            <path d="M481 370Q501 342 497 292Q488 257 529 263Q587 261 590 293Q574 330 577 368Q756 426 841 594Q913 748 896 900Q888 1105 742 1209Q642 1287 510 1282Q357 1288 242 1198Q123 1075 125 841Q125 605 283 455Q377 395 481 370Z" />
          </clipPath>
        </defs>
        <image
          href="/art/agriculture/origins/coffee-cherry-painted.webp"
          width={1024}
          height={1536}
          clipPath={`url(#${spriteId}-cherry)`}
        />
      </svg>
    );
  }
  return (
    <image
      href={`/art/agriculture/origins/${name}.webp`}
      x={x}
      y={y}
      width={width}
      height={height}
      className={className}
      pointerEvents="none"
    />
  );
}

export function MaterialDish({
  children,
  front = false,
}: {
  children?: ReactNode;
  front?: boolean;
}) {
  const id = useId();
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={id}>
          <path d="M-163 10Q0 90 163 10V120H-163Z" />
        </clipPath>
      </defs>
      <image
        href="/art/agriculture/tea/tray.png"
        x={-180}
        y={-90}
        width={360}
        height={230}
        clipPath={front ? `url(#${id})` : undefined}
      />
      {children}
    </g>
  );
}

export function Beans({ roasted = false }: { roasted?: boolean }) {
  return (
    <g style={roasted ? { filter: "sepia(1) saturate(2) brightness(.48)" } : undefined}>
      {[
        [-90, 0],
        [-35, -15],
        [25, -10],
        [80, 0],
        [-65, 30],
        [0, 25],
        [60, 27],
      ].map(([x, y], i) => (
        <OriginSprite key={i} name="coffee-bean" x={x - 25} y={y - 30} width={55} height={42} />
      ))}
    </g>
  );
}

export function FleshPile() {
  return (
    <g>
      {[
        [-65, 0],
        [0, -15],
        [60, 5],
        [-20, 30],
      ].map(([x, y], i) => (
        <OriginSprite key={i} name="lychee-flesh" x={x - 40} y={y - 50} width={80} height={80} />
      ))}
    </g>
  );
}

export function OriginCup({
  fill,
  coffee = false,
  streamFrom,
}: {
  fill: number;
  coffee?: boolean;
  streamFrom?: { x: number; y: number };
}) {
  const id = useId();
  const level = 324 - 90 * fill;
  return (
    <g
      transform="translate(-8 887) scale(1.7)"
      data-layer="origin-cup"
      data-surface-y={887 + level * 1.7}
    >
      <defs>
        <clipPath id={id}>
          <path d="M125 218Q181 196 237 218L224 321Q181 338 137 321Z" />
        </clipPath>
      </defs>
      <TeaCup />
      <g clipPath={`url(#${id})`}>
        {fill > 0 && (
          <g data-layer="origin-liquid">
            <rect
              x={120}
              y={level}
              width={125}
              height={120}
              fill={coffee ? "#633320" : "#f5edc6"}
              opacity={0.92}
            />
            <ellipse cx={181} cy={level} rx={59} ry={12} fill={coffee ? "#b87636" : "#fffbe4"} />
            <path
              d={`M146 ${level + 17}v43`}
              stroke="#fff6d8"
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.45}
            />
          </g>
        )}
      </g>
      {/* Keep the incoming stream behind the near glass rim and on the live liquid surface. */}
      {streamFrom && (
        <g className="origin-stream" pointerEvents="none">
          <path
            data-layer={coffee ? "coffee-filter-stream" : "origin-cup-stream"}
            d={`M${(streamFrom.x + 8) / 1.7} ${(streamFrom.y - 887) / 1.7}L181 ${level}`}
            stroke={coffee ? "#663923" : "#faf1ce"}
            strokeWidth={coffee ? 4.7 : 7}
            fill="none"
          />
          <path
            d={`M${(streamFrom.x + 8) / 1.7 + 1} ${(streamFrom.y - 887) / 1.7}L182 ${level}`}
            stroke={coffee ? "#c38a50" : "#fff"}
            strokeWidth={2}
            opacity={0.75}
            fill="none"
          />
          <ellipse
            cx={181}
            cy={level}
            rx={13}
            ry={3}
            stroke="#fff9dc"
            strokeWidth={2}
            fill="none"
          />
        </g>
      )}
      <TeaCup front />
    </g>
  );
}

export function FlowingLiquid({
  from,
  to,
  pale = false,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  pale?: boolean;
}) {
  return (
    <g pointerEvents="none" className="origin-stream">
      <path
        d={`M${from.x} ${from.y}Q${to.x} ${from.y + 45} ${to.x} ${to.y}`}
        fill="none"
        stroke={pale ? "#faf1ce" : "#dcfaff"}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <path
        d={`M${from.x + 2} ${from.y}Q${to.x + 3} ${from.y + 45} ${to.x + 3} ${to.y}`}
        fill="none"
        stroke="#fff"
        strokeWidth={3}
        opacity={0.75}
      />
      <ellipse
        cx={to.x}
        cy={to.y}
        rx={23}
        ry={6}
        fill="none"
        stroke={pale ? "#fff5c4" : "#fff"}
        strokeWidth={4}
      />
    </g>
  );
}

/** The front lip shares the basket's artboard geometry with the collection hit area. */
export function OriginBasket({ front = false }: { front?: boolean }) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer={front ? "origin-basket-front" : "origin-basket-back"}>
      <defs>
        <clipPath id={id}>
          <path d="M310 1355Q570 1510 815 1355V1670H310Z" />
        </clipPath>
      </defs>
      <image
        href="/art/agriculture/origins/empty-basket.webp"
        x={305}
        y={1195}
        width={510}
        height={465}
        preserveAspectRatio="none"
        clipPath={front ? `url(#${id})` : undefined}
      />
    </g>
  );
}
