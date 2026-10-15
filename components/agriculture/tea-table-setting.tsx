// Keep the cup, falling bundle and pour hit area on the same table coordinates.
export const TEA_POUR_OFFSET_X = -100;
export const TEA_POUR_TRANSFORM = `translate(${TEA_POUR_OFFSET_X} 650) scale(2.1)`;
export const TEA_PACK_TRANSITION_MS = 4600;
export const TEA_KETTLE_REST = { x: 272, y: 235 };
export const TEA_KETTLE_SCALE = 1.5;
export const TEA_KETTLE_SPOUT = { x: -77, y: -72 };
export const TEA_STREAM_THROW = 14;
export const TEA_BUNDLE_BOTTOM_Y = 302;

export function TeaTableSetting({
  entering = false,
  staggerShrubs = false,
}: {
  entering?: boolean;
  staggerShrubs?: boolean;
}) {
  return (
    <g
      className={entering && !staggerShrubs ? "tea-pack-table" : undefined}
      data-layer="packing-table"
      pointerEvents="none"
    >
      <image
        className={entering && staggerShrubs ? "pandan-shrubs-enter" : undefined}
        href="/art/agriculture/tea/packing-shrubs.png"
        y={-190}
        width={862}
        height={1800}
        preserveAspectRatio="none"
        data-layer="packing-shrubs"
      />
      <image
        className={entering && staggerShrubs ? "tea-pack-table" : undefined}
        href="/art/agriculture/tea/worktable-reference.png"
        width={862}
        height={1824}
        preserveAspectRatio="none"
      />
    </g>
  );
}

export function TeaTableForeground({ entering = false }: { entering?: boolean }) {
  return (
    <image
      className={entering ? "tea-pack-foreground" : undefined}
      href="/art/agriculture/tea/packing-foreground.png"
      y={890}
      width={441}
      height={934}
      preserveAspectRatio="none"
      pointerEvents="none"
      data-layer="packing-foreground"
    />
  );
}

export function TeaBoundBundle() {
  return (
    <image
      href="/art/agriculture/tea/packing-ball-bound.png"
      x={-45}
      y={-45}
      width={90}
      height={90}
      className="tea-bound-warm"
    />
  );
}
