import { TeaKettle } from "./tea-art";
import { TeaTableSetting, TeaTableForeground } from "./tea-table-setting";
import { Beans, FlowingLiquid, MaterialDish, OriginCup, OriginSprite } from "./origin-art";
import { OriginHarvestScene } from "./origin-harvest-scene";
import type { OriginGesture } from "./use-origin-gesture";

export function CoffeeScene({
  index,
  completed,
  gesture: g,
}: {
  index: number;
  completed: boolean;
  gesture: OriginGesture;
}) {
  if (index === 0) return <OriginHarvestScene coffee gesture={g} />;
  return (
    <>
      <TeaTableSetting entering />
      {index === 1 ? (
        <>
          <g className={g.accepted && g.phase === 0 ? "origin-roasting" : undefined}>
            <OriginSprite name="coffee-roaster" x={435} y={895} width={350} height={480} />
          </g>
          {!g.accepted && (
            <g
              role="button"
              aria-label="倾倒生豆"
              aria-describedby="origin-key-help"
              tabIndex={0}
              className="origin-object"
              transform={`translate(${g.position.x} ${g.position.y})`}
              {...g.handlers}
            >
              <ellipse rx={180} ry={100} fill="transparent" />
              <MaterialDish />
              <Beans />
              <MaterialDish front />
            </g>
          )}
          {g.accepted && g.phase < 1 && (
            <>
              <g transform="translate(475 815) rotate(35)">
                <MaterialDish />
              </g>
              <g className="origin-falling-beans" transform="translate(590 980) scale(.55)">
                <Beans roasted={g.phase === 0} />
              </g>
            </>
          )}
          {g.phase >= 1 && (
            <g transform="translate(240 1320)" className="origin-process-arrive" key={g.phase}>
              <MaterialDish />
              {g.phase === 1 ? (
                <Beans roasted />
              ) : (
                <OriginSprite name="coffee-grounds" x={-100} y={-45} width={200} height={85} />
              )}
              <MaterialDish front />
            </g>
          )}
        </>
      ) : (
        <>
          <OriginCup coffee fill={completed ? 1 : g.water} />
          <OriginSprite name="coffee-dripper" x={140} y={1040} width={320} height={245} />
          <OriginSprite name="coffee-grounds" x={217} y={1075} width={167} height={55} />
          <g
            role="button"
            aria-label="提壶注水"
            aria-describedby="origin-key-help"
            tabIndex={g.busy ? -1 : 0}
            className="origin-object"
            transform={`translate(${g.position.x} ${g.position.y})`}
            {...g.handlers}
          >
            <g
              transform={`translate(-154 -144) rotate(${g.pouring ? -12 : 0}) translate(154 144) scale(2)`}
            >
              <TeaKettle />
            </g>
            <rect x={-70} y={-245} width={210} height={305} fill="transparent" />
          </g>
          {g.pouring && (
            <>
              <FlowingLiquid
                from={{ x: g.position.x - 154, y: g.position.y - 144 }}
                to={{ x: 300, y: 1080 }}
              />
              <path
                data-layer="coffee-filter-stream"
                d="M300 1258v55"
                stroke="#663923"
                strokeWidth={8}
                strokeLinecap="round"
              />
            </>
          )}
          {(g.accepted || completed) && (
            <path
              className="origin-steam"
              d="M275 1010q-20-30 0-60t0-50m45 110q20-35 0-60"
              stroke="#fffbe9"
              fill="none"
              strokeWidth={8}
              strokeLinecap="round"
            />
          )}
        </>
      )}
      <TeaTableForeground entering />
    </>
  );
}
