import { TeaTableSetting, TeaTableForeground } from "./tea-table-setting";
import { FleshPile, FlowingLiquid, MaterialDish, OriginCup, OriginSprite } from "./origin-art";
import { OriginHarvestScene } from "./origin-harvest-scene";
import type { OriginGesture } from "./use-origin-gesture";

export function LycheeScene({
  index,
  completed,
  gesture: g,
}: {
  index: number;
  completed: boolean;
  gesture: OriginGesture;
}) {
  if (index === 0) return <OriginHarvestScene coffee={false} gesture={g} />;
  const peel = Math.min(1, (g.position.x - 430) / 180);
  return (
    <>
      <TeaTableSetting entering />
      {index === 1 ? (
        <>
          <defs>
            <clipPath id="origin-shell-left">
              <rect x={-170} y={-170} width={170} height={340} />
            </clipPath>
            <clipPath id="origin-shell-right">
              <rect y={-170} width={170} height={340} />
            </clipPath>
          </defs>
          <g transform="translate(585 1390)">
            <MaterialDish />

            <MaterialDish front />
          </g>
          <g
            transform={`translate(${g.phase >= 1 ? 585 : 430} ${g.phase >= 1 ? 1380 : 1150}) scale(${g.phase >= 1 ? 0.5 : 1})`}
            className="origin-flesh-travel"
          >
            <OriginSprite name="lychee-flesh" x={-115} y={-120} width={230} height={240} />
          </g>
          <g transform={`translate(${430 - peel * 65} ${1150 + peel * 70}) rotate(${-peel * 25})`}>
            <g clipPath="url(#origin-shell-left)">
              <OriginSprite name="lychee-shell" x={-170} y={-170} width={340} />
            </g>
          </g>
          <g
            role="button"
            aria-label="向外剥开果壳"
            aria-describedby="origin-key-help"
            tabIndex={g.busy ? -1 : 0}
            className="origin-object origin-peel"
            transform={`translate(${g.position.x} ${1150 + peel * 55}) rotate(${peel * 25})`}
            {...g.handlers}
          >
            <rect x={0} y={-170} width={170} height={340} fill="transparent" />
            <g clipPath="url(#origin-shell-right)">
              <OriginSprite name="lychee-shell" x={-170} y={-170} width={340} />
            </g>
          </g>
          {peel > 0 && !g.accepted && (
            <OriginSprite name="lychee-seed" x={398} y={1060} width={70} height={80} />
          )}
          {g.accepted && (
            <g className="origin-seed-out" transform="translate(250 1390)">
              <OriginSprite name="lychee-seed" x={-55} y={-45} width={110} height={90} />
            </g>
          )}
        </>
      ) : (
        <>
          <OriginSprite name="lychee-juicer" x={440} y={845} width={365} height={545} />
          <OriginCup fill={completed ? 1 : g.phase < 1 ? 0 : g.phase === 1 ? 0.45 : 1} />
          {!g.accepted && !completed && (
            <g
              role="button"
              aria-label="倾倒去核果肉"
              aria-describedby="origin-key-help"
              tabIndex={0}
              className="origin-object"
              transform={`translate(${g.position.x} ${g.position.y})`}
              {...g.handlers}
            >
              <ellipse rx={180} ry={100} fill="transparent" />
              <MaterialDish />
              <FleshPile />
              <MaterialDish front />
            </g>
          )}
          {g.accepted && g.phase < 1 && (
            <>
              <g transform="translate(420 800) rotate(35)">
                <MaterialDish />
              </g>
              <g transform="translate(600 990) scale(.7)" className="origin-crushing">
                <FleshPile />
              </g>
            </>
          )}
          {g.phase >= 1 && !completed && (
            <FlowingLiquid from={{ x: 468, y: 1200 }} to={{ x: 300, y: 1320 }} pale />
          )}
        </>
      )}
      <TeaTableForeground entering />
    </>
  );
}
