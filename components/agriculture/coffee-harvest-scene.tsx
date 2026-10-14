import { useId, type CSSProperties } from "react";
import { CoffeeSeed } from "./coffee-materials";
import { CoffeeFruitPrepScene } from "./coffee-fruit-prep-scene";
import { TeaTableSetting, TeaTableForeground } from "./tea-table-setting";
import type { CoffeeHarvest } from "./use-coffee-harvest";
import { COFFEE_FLOOR_BEANS, coffeeFloorBean } from "./coffee-bean-layout";

export function CoffeeHarvestScene({ harvest: h }: { harvest: CoffeeHarvest }) {
  const id = useId();
  const working = ["wash", "dry", "hull"].includes(h.phase);
  const labels = { wash: "搓洗咖啡豆", dry: "摊晒木耙", hull: "脱壳木辊" };
  const toolX = (h.toolX - 430) / 2;
  const tool = working ? (
    <g
      role="slider"
      aria-label={labels[h.phase as keyof typeof labels]}
      aria-describedby="origin-key-help"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(h.progress * 100)}
      aria-orientation={h.phase === "hull" ? "vertical" : "horizontal"}
      tabIndex={h.changing ? -1 : 0}
      aria-disabled={h.changing}
      className={
        h.changing
          ? "origin-object coffee-phase-tool is-leaving"
          : "origin-object coffee-phase-tool"
      }
      key={h.phase}
      pointerEvents={h.changing ? "none" : undefined}
      {...h.handlers()}
    >
      {h.phase === "wash" ? (
        <g transform={`translate(${toolX} -25)`}>
          <ellipse cy={12} rx={38} ry={9} fill="#4e432c" opacity={0.2} />
          <rect
            x={-36}
            y={-14}
            width={72}
            height={26}
            rx={12}
            fill={`url(#${id}-wood)`}
            stroke="#916840"
            strokeWidth={1.5}
          />
          <path d="M-27-4h54M-22 3h46" stroke="#efcf99" strokeWidth={1.2} opacity={0.7} />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={`M${-29 + i * 5} 10v10`}
              stroke="#b99054"
              strokeWidth={3}
              strokeLinecap="round"
            />
          ))}
          {h.holding && (
            <g className="coffee-wash-ripples" pointerEvents="none">
              <ellipse cy={8} rx={48} ry={15} fill="none" stroke="#f9e7bd" strokeWidth={1.2} />
              <ellipse
                cy={8}
                rx={58}
                ry={20}
                fill="none"
                stroke="#fff2d4"
                strokeWidth={0.8}
                opacity={0.5}
              />
            </g>
          )}
          <rect x={-55} y={-40} width={110} height={80} fill="transparent" />
        </g>
      ) : h.phase === "dry" ? (
        <g transform={`translate(${toolX} -25)`}>
          <ellipse cy={17} rx={37} ry={6} fill="#6f4b26" opacity={0.2} />
          <path d="M0-4v-77" stroke="#805833" strokeWidth={7} strokeLinecap="round" />
          <path d="M-1-5v-75" stroke="#cfaa71" strokeWidth={3} strokeLinecap="round" />
          <rect
            x={-34}
            y={-9}
            width={68}
            height={18}
            rx={5}
            fill={`url(#${id}-wood)`}
            stroke="#805936"
            strokeWidth={1.8}
          />
          {[-25, -9, 9, 25].map((x) => (
            <path key={x} d={`M${x} 6v20`} stroke="#a37543" strokeWidth={4} strokeLinecap="round" />
          ))}
          <rect x={-48} y={-90} width={96} height={130} fill="transparent" />
        </g>
      ) : (
        <g transform={`translate(0 ${(h.toolY - 1300) / 2})`}>
          <ellipse cy={17} rx={78} ry={9} fill="#604024" opacity={0.22} />
          <path d="M-72 0h-27m171 0h27" stroke="#94683c" strokeWidth={7} strokeLinecap="round" />
          <rect
            x={-73}
            y={-16}
            width={146}
            height={32}
            rx={14}
            fill={`url(#${id}-wood)`}
            stroke="#7e5632"
            strokeWidth={2}
          />
          <path
            d={`M-56 ${-9 + ((h.toolY - 1195) % 16)}q50-3 110 0`}
            stroke="#e8c796"
            strokeWidth={1.5}
            opacity={0.65}
          />
          <ellipse cx={-64} rx={6} ry={13} fill="#b18450" opacity={0.5} />
          <rect x={-110} y={-30} width={220} height={60} fill="transparent" />
        </g>
      )}
    </g>
  ) : undefined;
  return (
    <g
      data-testid="coffee-harvest"
      data-harvest-phase={h.phase}
      data-work-progress={h.progress.toFixed(3)}
      data-sorted={h.selected.length}
      data-peeled={h.peeled.length}
      data-peel-step={h.peeling.step}
      data-selection-moving={h.selectionMoving}
      data-arriving={h.arriving}
      data-changing={h.changing}
    >
      <g>
        <g className="coffee-worktable-arrive">
          <TeaTableSetting />
        </g>
        <defs>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#f0d3a2" />
            <stop offset=".4" stopColor="#cba16a" />
            <stop offset="1" stopColor="#987047" />
          </linearGradient>
          <linearGradient id={`${id}-sun`} x1=".85" y1="0" x2=".35" y2="1">
            <stop stopColor="#fff3bb" stopOpacity={0.01} />
            <stop offset=".55" stopColor="#ffe7a0" stopOpacity={0.07} />
            <stop offset="1" stopColor="#fff0be" stopOpacity={0.22} />
          </linearGradient>
        </defs>
        {h.phase === "dry" && (
          <g
            className="coffee-sunlight-arrive"
            pointerEvents="none"
            data-layer="coffee-background-sunlight"
          >
            <path d="M671 563L131 1375Q430 1460 741 1360L710 565Z" fill={`url(#${id}-sun)`} />
            <path d="M688 570L292 1376L457 1400L703 570Z" fill="#fff2bc" opacity={0.035} />
          </g>
        )}
        <CoffeeFruitPrepScene harvest={h} tool={tool}>
          {["wash", "dry", "hull", "ready"].includes(h.phase) &&
            COFFEE_FLOOR_BEANS.map((bean, i) => {
              const placement = coffeeFloorBean(bean, h.phase, h.progress, h.toolX, h.holding);
              const { x, y } = placement;
              const cracked =
                h.phase === "ready" ||
                (h.phase === "hull" && i < Math.floor(h.progress * COFFEE_FLOOR_BEANS.length));
              return (
                <g
                  key={bean.id}
                  data-floor-bean={bean.id}
                  className={h.phase === "wash" ? "coffee-wash-bean-arrive" : undefined}
                  style={
                    h.phase === "wash"
                      ? ({
                          "--spread-x": `${(h.peeling.placed[Math.floor(i / 2)]?.x ?? 0) + (i % 2 ? 10 : -9) - x}px`,
                          "--spread-y": `${(h.peeling.placed[Math.floor(i / 2)]?.y ?? -18) + (i % 2 ? 5 : -1) - y}px`,
                          "--spread-opacity": i < 6 ? 1 : 0,
                          animationDelay: `${350 + (i < 6 ? 0 : i * 12)}ms`,
                        } as CSSProperties)
                      : undefined
                  }
                >
                  <CoffeeSeed {...placement} wet={h.phase === "wash"} husk={!cracked} />
                  {cracked && h.phase === "hull" && (
                    <path
                      d={`M${x + 14} ${y + 8}q10-9 14 5q-7 6-14-5Z`}
                      fill="#d2b581"
                      stroke="#9c7b4e"
                      strokeWidth={0.8}
                    />
                  )}
                </g>
              );
            })}
          {h.phase === "wash" &&
            Array.from({ length: 9 }, (_, i) => (
              <ellipse
                key={i}
                cx={-102 + i * 25}
                cy={-9 + (i % 3) * 11}
                rx={3 + (i % 2)}
                ry={1.5}
                fill="#fff5cf"
                opacity={(1 - h.progress) * 0.6}
              />
            ))}
        </CoffeeFruitPrepScene>
        {working && (
          <g
            role="progressbar"
            aria-label={`${h.title}进度`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(h.progress * 100)}
          >
            <rect x={280} y={1475} width={300} height={12} rx={6} fill="#5b4330" opacity={0.22} />
            <rect x={282} y={1477} width={296} height={8} rx={4} fill="#eee0bf" opacity={0.72} />
            <rect x={282} y={1477} width={296 * h.progress} height={8} rx={4} fill="#42665a" />
          </g>
        )}
        <g className="coffee-worktable-arrive">
          <TeaTableForeground />
        </g>
      </g>
    </g>
  );
}
