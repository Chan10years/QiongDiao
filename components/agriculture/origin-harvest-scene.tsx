import { TeaHarvestForeground, TeaKettle } from "./tea-art";
import { TeaTableSetting } from "./tea-table-setting";
import { Beans, FlowingLiquid, MaterialDish, OriginSprite, OriginBasket } from "./origin-art";
import type { OriginGesture } from "./use-origin-gesture";

export function OriginHarvestScene({
  coffee,
  gesture: g,
}: {
  coffee: boolean;
  gesture: OriginGesture;
}) {
  const fruit = coffee ? "coffee-cherry" : "lychee-cluster";
  const processing = g.phase >= 0;
  return (
    <>
      {!processing && (
        <>
          <g
            className={
              g.accepted
                ? "origin-harvest-out"
                : g.holding && !g.detached
                  ? "origin-branch-tug"
                  : "origin-branch"
            }
          >
            <OriginSprite
              name={coffee ? "coffee-branch" : "lychee-branch"}
              x={-90}
              y={650}
              width={680}
              height={960}
            />
          </g>
          <OriginBasket />
          {g.accepted &&
            (coffee ? (
              <>
                <ellipse cx={584} cy={1451} rx={39} ry={10} fill="#64391d" opacity={0.28} />
                <g transform="translate(587 1445)" data-layer="coffee-fruit-in-basket">
                  <g className="coffee-fruit-settle">
                    <OriginSprite name={fruit} x={-48} y={-76} width={96} height={110} />
                  </g>
                </g>
              </>
            ) : (
              <OriginSprite name={fruit} x={520} y={1290} width={130} height={130} />
            ))}
          <OriginBasket front />
          <TeaHarvestForeground />
          {!g.accepted && (
            <g
              role="button"
              tabIndex={0}
              aria-label={coffee ? "采摘成熟咖啡果" : "采收成熟荔枝"}
              aria-describedby="origin-key-help"
              className="origin-object origin-pick"
              data-detached={g.detached}
              transform={`translate(${g.position.x} ${g.position.y})`}
              {...g.handlers}
            >
              <circle r={110} fill="transparent" />
              <OriginSprite name={fruit} x={-95} y={-95} width={190} height={190} />
            </g>
          )}
        </>
      )}
      {processing && (
        <>
          <TeaTableSetting entering />
          <g transform="translate(430 1280)" className="origin-process-arrive" key={g.phase}>
            <MaterialDish />
            {coffee && g.phase >= 1 ? (
              <Beans />
            ) : (
              <OriginSprite name={fruit} x={-85} y={-125} width={170} height={170} />
            )}
            <MaterialDish front />
          </g>
          {coffee && g.phase === 2 && (
            <>
              <g transform="translate(680 1110) scale(1.3)">
                <TeaKettle />
              </g>
              <FlowingLiquid from={{ x: 580, y: 1016 }} to={{ x: 450, y: 1250 }} />
            </>
          )}
          {coffee && g.phase === 1 && (
            <OriginSprite name="coffee-cherry" x={200} y={1380} width={80} height={80} />
          )}
          {coffee && g.phase === 3 && (
            <g className="origin-drying-light" pointerEvents="none">
              <circle cx={650} cy={890} r={54} fill="#ffe78e" />
              <path
                d="m615 950-70 220m105-210v220m35-210 70 180"
                stroke="#ffe78e"
                strokeWidth={12}
                opacity={0.45}
              />
            </g>
          )}
          {coffee && g.phase === 4 && (
            <OriginSprite name="coffee-bean" x={560} y={1330} width={115} height={90} />
          )}
        </>
      )}
    </>
  );
}
