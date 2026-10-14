import { OriginSprite } from "./origin-art";
import { TeaHarvestForeground } from "./tea-art";
import type { OriginGesture, OriginGestureLayout } from "./use-origin-gesture";

// Gesture anchors and the visible branch/basket use the same artboard coordinates.
export const COFFEE_PICK_LAYOUT: OriginGestureLayout = {
  start: { x: 298, y: 1004 },
  target: { x: 645, y: 1308 },
  radius: { x: 128, y: 55 },
  phaseDelay: 850,
  completionDelay: 1100,
};

function Cherry({
  x,
  y,
  size = 38,
  angle = 0,
  green = false,
}: {
  x: number;
  y: number;
  size?: number;
  angle?: number;
  green?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${angle})`}
      style={green ? { filter: "hue-rotate(85deg) saturate(.55)" } : undefined}
    >
      <OriginSprite
        name="coffee-cherry"
        x={-size / 2}
        y={-size * 0.6}
        width={size}
        height={size * 1.2}
      />
    </g>
  );
}

export function CoffeePickingScene({ gesture: g }: { gesture: OriginGesture }) {
  const fruit = (
    <g
      role="button"
      tabIndex={0}
      aria-label="采摘成熟咖啡果"
      aria-describedby="origin-key-help"
      className="origin-object origin-pick coffee-pick"
      data-detached={g.detached}
      data-hint-active={!g.detached && !g.holding}
      data-holding={g.holding}
      transform={`translate(${g.position.x} ${g.position.y})`}
      {...g.handlers}
    >
      <g>
        <circle r={52} fill="transparent" stroke="none" />
      </g>
      <g className="coffee-cherry-sway">
        <Cherry x={0} y={0} size={56} />
      </g>
    </g>
  );
  return (
    <g data-testid="coffee-picking-scene" data-accepted={g.accepted}>
      {/* Keep the whole plant on one depth plane; neither its trunk nor leaves cross the basket. */}
      <g data-layer="coffee-picking-tree">
        <OriginSprite name="coffee-branch" x={-100} y={690} width={520} height={800} />
        <g pointerEvents="none" data-layer="coffee-attached-fruits">
          <path
            d="M279 952Q282 962 273 966M327 930Q337 940 330 947M257 1134Q266 1146 260 1156M285 1127Q303 1143 295 1152"
            fill="none"
            stroke="#6d7a38"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Cherry x={273} y={989} size={38} angle={-12} />
          <Cherry x={330} y={970} size={36} angle={10} green />
          <Cherry x={260} y={1178} size={37} angle={-9} />
          <Cherry x={295} y={1173} size={35} angle={13} />
          {!g.detached && !g.accepted && (
            <path
              d="M298 945Q309 960 298 975"
              fill="none"
              stroke="#6d7a38"
              strokeWidth={3}
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
      <TeaHarvestForeground />
      {!g.accepted && fruit}
    </g>
  );
}
