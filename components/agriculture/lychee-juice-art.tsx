import { useId } from "react";
import type { OriginGestureLayout } from "./use-origin-gesture";

// All anchors share the scene artboard, including the visible hopper and nozzle.
export const LYCHEE_JUICE_LAYOUT: OriginGestureLayout = {
  start: { x: 400, y: 1430 },
  target: { x: 474, y: 740 },
  radius: { x: 125, y: 105 },
  phaseDelay: 500,
};
export const LYCHEE_JUICE_SPOUT = { x: 183, y: 990 };
export const LYCHEE_JUICE_BOWL_SCALE = 1.55;
// The cup's local center is -8 + 181 * 1.7; keep it directly under the nozzle.
export const LYCHEE_JUICE_CUP = { x: 183 - (-8 + 181 * 1.7) * 0.9, y: -92, scale: 0.9 };
const art = (name: string) => `/art/agriculture/lychee/juice-${name}-v4.png`;

export function LycheeJuicer({
  front = false,
  spoutFront = false,
}: {
  front?: boolean;
  spoutFront?: boolean;
}) {
  const id = useId();
  return (
    <svg
      x={158}
      y={718}
      width={671}
      height={499.2}
      viewBox="90 56 1340 997"
      pointerEvents="none"
      data-layer={
        spoutFront ? "lychee-spout-front" : front ? "lychee-hopper-front" : "lychee-juicer"
      }
    >
      <defs>
        <clipPath id={id}>
          {spoutFront ? (
            <rect x={85} y={400} width={225} height={225} />
          ) : (
            <path d="M400 103H1030V410H400Z" />
          )}
        </clipPath>
      </defs>
      <image
        href={art("machine")}
        width={1448}
        height={1086}
        clipPath={front || spoutFront ? `url(#${id})` : undefined}
      />
    </svg>
  );
}

export function LycheeJuiceFlesh({ front = false }: { front?: boolean }) {
  return (
    <g pointerEvents="none" data-layer="juice-flesh">
      {[
        [-40, -25, -15],
        [6, -38, 12],
        [44, -17, 26],
        [-14, 0, -8],
      ].map(
        ([x, y, angle], i) =>
          (!front || i >= 2) && (
            <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
              <svg x={-33} y={-36} width={66} height={64} viewBox="145 175 970 935">
                <image href={art("flesh")} width={1254} height={1254} />
              </svg>
            </g>
          ),
      )}
    </g>
  );
}

export function LycheeJuiceBowl({ front = false }: { front?: boolean }) {
  const id = useId();
  return (
    <g pointerEvents="none" data-layer={front ? "juice-bowl-front" : "juice-bowl-back"}>
      <defs>
        {/* Cover only the near wall, so separate flesh can sit inside the bowl. */}
        <clipPath id={id}>
          <path d="M-110 -20Q0 25 110 -20V90H-110Z" />
        </clipPath>
      </defs>
      <g clipPath={front ? `url(#${id})` : undefined}>
        <svg x={-110} y={-55} width={220} height={123} viewBox="55 133 1428 800">
          <defs>
            {/* Keep the generated soft exterior halo outside the rendered sprite. */}
            <clipPath id={`${id}-silhouette`}>
              <path d="M57 357C57 232 372 135 768 135S1480 232 1480 357Q1480 388 1462 415C1435 638 1290 772 1101 833L1101 855C1101 965 432 965 432 855L432 831C233 772 98 620 75 415Q57 386 57 357Z" />
            </clipPath>
          </defs>
          <image
            href={art("bowl")}
            width={1536}
            height={1024}
            clipPath={`url(#${id}-silhouette)`}
          />
        </svg>
      </g>
    </g>
  );
}
