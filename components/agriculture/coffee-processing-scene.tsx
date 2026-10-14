import { useId, type CSSProperties } from "react";
import { OriginSprite } from "./origin-art";
import { CoffeeTray, CoffeeBeanPile } from "./coffee-materials";
import { CoffeeGroundCup } from "./coffee-ground-cup";
import { CoffeeBrewStation, CoffeeRestingKettle, BrewAccessories } from "./coffee-brewing-scene";
import {
  COFFEE_CRANK,
  COFFEE_GRINDER_TARGET,
  COFFEE_ROASTER_TARGET,
  type CoffeeProcessing,
} from "./use-coffee-processing";

function Bean({ x, y, color, angle = 0 }: { x: number; y: number; color: string; angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <ellipse rx={14} ry={9} fill={color} stroke="#493a24" strokeWidth={1.5} />
      <path d="M-10 0Q0-5 10 0" stroke="#f4d79a" strokeOpacity={0.48} strokeWidth={2} fill="none" />
    </g>
  );
}

export function CoffeeProcessingScene({ processing: p }: { processing: CoffeeProcessing }) {
  const id = useId().replaceAll(":", "");
  const roaster = [
    "load-roaster",
    "drop-beans",
    "roasting",
    "unload-roaster",
    "emptying-roaster",
    "cooling",
  ].includes(p.phase);
  const loading = p.phase === "load-roaster" || p.phase === "load-grinder";
  const dropping = p.phase === "drop-beans" || p.phase === "fill-grinder";
  const grinding = p.phase === "grinding";
  const active = grinding && p.moving;
  const target = roaster ? COFFEE_ROASTER_TARGET : COFFEE_GRINDER_TARGET;
  const roast = p.roastProgress;
  const beanColor = `rgb(${Math.round(160 - roast * 58)}, ${Math.round(165 - roast * 112)}, ${Math.round(101 - roast * 74)})`;
  const knob = {
    x: COFFEE_CRANK.x + Math.sin((p.crankAngle * Math.PI) / 180) * 145,
    y: COFFEE_CRANK.y - Math.cos((p.crankAngle * Math.PI) / 180) * 145,
  };
  return (
    <g
      data-testid="coffee-processing"
      data-coffee-phase={p.phase}
      data-grind-progress={p.grindProgress.toFixed(3)}
      data-roast-progress={roast.toFixed(3)}
      data-grinding={active}
      data-handoff-progress={p.handoffProgress.toFixed(3)}
    >
      <defs>
        <clipPath id={`${id}-drum`}>
          <ellipse cx={651} cy={1127} rx={100} ry={64} />
        </clipPath>
        <linearGradient id={`${id}-metal`} x1="0" x2="1">
          <stop stopColor="#0c5a53" />
          <stop offset=".4" stopColor="#5aa28a" />
          <stop offset=".7" stopColor="#287a6c" />
          <stop offset="1" stopColor="#134c46" />
        </linearGradient>
        <linearGradient id={`${id}-brass`} x1="0" x2="1">
          <stop stopColor="#a5652f" />
          <stop offset=".45" stopColor="#f8d691" />
          <stop offset="1" stopColor="#b77637" />
        </linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#b7824c" />
          <stop offset=".5" stopColor="#e7b977" />
          <stop offset="1" stopColor="#9b6438" />
        </linearGradient>
        <clipPath id={`${id}-hopper`}>
          <path d="M491 988H669L629 1073H531Z" />
        </clipPath>
      </defs>
      {roaster ? (
        <g key="roaster">
          <g
            className={
              p.phase === "cooling"
                ? "coffee-machine-enter coffee-roaster-clear"
                : "coffee-machine-enter"
            }
            data-layer="coffee-roaster-body"
          >
            <ellipse cx={589} cy={1321} rx={203} ry={25} fill="#59482b" opacity={0.16} />
            <OriginSprite name="coffee-roaster" x={385} y={850} width={392} height={453} />
            {["roasting", "unload-roaster", "emptying-roaster", "cooling"].includes(p.phase) && (
              <>
                <g
                  clipPath={`url(#${id}-drum)`}
                  data-testid="coffee-roast-window"
                  data-beans-remaining={
                    p.phase === "cooling" ? 0 : Math.ceil(17 * (1 - p.unloadProgress))
                  }
                >
                  <ellipse cx={651} cy={1127} rx={100} ry={64} fill="#302a20" />
                  <ellipse
                    className={p.phase === "roasting" ? "coffee-heat-glow" : undefined}
                    cx={651}
                    cy={1150}
                    rx={110}
                    ry={65}
                    fill="#da7c2e"
                    opacity={0.12 + roast * 0.2}
                  />
                  {Array.from(
                    { length: p.phase === "cooling" ? 0 : Math.ceil(17 * (1 - p.unloadProgress)) },
                    (_, i) => (
                      <g
                        key={i}
                        transform={`translate(${574 + (i % 5) * 36} ${1098 + Math.floor(i / 5) * 22})`}
                      >
                        <g
                          className={p.phase === "roasting" ? "coffee-tumbling-bean" : undefined}
                          style={
                            {
                              "--bean-delay": `${-i * 0.19}s`,
                              "--bean-turn": `${i % 2 ? 160 : -140}deg`,
                            } as CSSProperties
                          }
                        >
                          <Bean x={0} y={0} color={beanColor} angle={i * 39} />
                        </g>
                      </g>
                    ),
                  )}
                  <path d="M550 1134L741 1119" stroke="#b47e41" strokeWidth={8} opacity={0.6} />
                  <path d="M577 1077L676 1065L591 1168L555 1154Z" fill="#fff5d3" opacity={0.11} />
                </g>
                <ellipse
                  cx={651}
                  cy={1127}
                  rx={101}
                  ry={65}
                  fill="none"
                  stroke="#d7a15c"
                  strokeWidth={4}
                />
                <circle
                  cx={475}
                  cy={1215}
                  r={8}
                  fill={p.phase === "roasting" ? "#f8c05e" : "#bce5b0"}
                  className={p.phase === "roasting" ? "coffee-status-light" : undefined}
                />
              </>
            )}
          </g>
          {p.phase === "unload-roaster" && (
            <>
              <CoffeeTray x={220} y={1310} />
              <ellipse
                cx={220}
                cy={1310}
                rx={120}
                ry={45}
                fill="#fff1b0"
                fillOpacity={0.15}
                stroke="#fff2bd"
                strokeWidth={4}
                strokeDasharray="10 8"
              />
              <g
                role="button"
                aria-label="取出熟豆"
                aria-describedby="origin-key-help"
                tabIndex={0}
                className="origin-object"
                transform={`translate(${p.position.x} ${p.position.y})`}
                {...p.handlers}
              >
                <ellipse rx={110} ry={75} fill="transparent" />
                {p.holding ? (
                  <g transform="scale(.65)">
                    <CoffeeBeanPile roasted />
                  </g>
                ) : (
                  <path d="M-25 50h50" stroke="#f1d297" strokeWidth={11} strokeLinecap="round" />
                )}
              </g>
            </>
          )}
          {p.phase === "emptying-roaster" && (
            <>
              <CoffeeTray x={220} y={1310}>
                <CoffeeBeanPile roasted amount={p.unloadProgress} />
              </CoffeeTray>
              {Array.from({ length: 9 }, (_, i) => (
                <g key={i} transform={`translate(${651 + (i % 3) * 14} ${1155 + (i % 2) * 10})`}>
                  <g className="coffee-discharge-bean" style={{ animationDelay: `${i * 0.08}s` }}>
                    <Bean x={0} y={0} color="#66351f" angle={i * 31} />
                  </g>
                </g>
              ))}
            </>
          )}
          {p.phase === "roasting" && (
            <g
              role="progressbar"
              aria-label="烘焙进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(roast * 100)}
            >
              <rect x={478} y={1348} width={247} height={10} rx={5} fill="#d5c7a8" />
              <rect x={478} y={1348} width={247 * roast} height={10} rx={5} fill="#aa6534" />
            </g>
          )}
          {p.phase === "cooling" && (
            <g transform="translate(220 1310)">
              <CoffeeTray>
                <CoffeeBeanPile roasted />
              </CoffeeTray>
              {[0, 1, 2].map((i) => (
                <path
                  key={i}
                  className="coffee-cooling-steam"
                  style={{ animationDelay: `${i * -0.6}s` }}
                  d={`M${-45 + i * 45} -55q-18-22 0-44t0-44`}
                  fill="none"
                  stroke="#fffdf0"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
        </g>
      ) : (
        <g
          className={
            p.phase === "grounds"
              ? "coffee-machine-enter coffee-grinder-clear"
              : "coffee-machine-enter"
          }
          key="grinder"
          data-layer="coffee-grinder-body"
        >
          <g data-testid="coffee-grinder" className={active ? "coffee-grinder-working" : undefined}>
            <ellipse cx={580} cy={1395} rx={157} ry={20} fill="#59482b" opacity={0.16} />
            <rect
              x={444}
              y={1357}
              width={272}
              height={34}
              rx={12}
              fill={`url(#${id}-wood)`}
              stroke="#785737"
              strokeWidth={4}
            />
            <path
              d="M465 1135L449 1354H494L509 1163H651L668 1354H711L695 1135Z"
              fill={`url(#${id}-metal)`}
              stroke="#315d4d"
              strokeWidth={5}
            />
            <rect
              x={481}
              y={1066}
              width={198}
              height={167}
              rx={36}
              fill={`url(#${id}-metal)`}
              stroke="#244d43"
              strokeWidth={5}
            />
            <rect x={492} y={1083} width={176} height={18} rx={9} fill={`url(#${id}-brass)`} />
            <circle cx={580} cy={1150} r={44} fill="#eac887" stroke="#986436" strokeWidth={5} />
            <g transform={`translate(580 1150) rotate(${p.grindProgress * 1500})`}>
              <path
                d="M-28 0H28M0-28V28M-20-20L20 20M20-20L-20 20"
                stroke="#8f6137"
                strokeWidth={6}
              />
              <circle r={10} fill="#bf965d" />
            </g>
            <path
              d="M491 988H669L629 1073H531Z"
              fill="#d7e7d3"
              fillOpacity={0.74}
              stroke="#5e8070"
              strokeWidth={4}
            />
            <g clipPath={`url(#${id}-hopper)`}>
              {(grinding || p.phase === "grounds") && (
                <g transform={`translate(0 ${p.grindProgress * 90})`}>
                  {Array.from({ length: 15 }, (_, i) => (
                    <Bean
                      key={i}
                      x={509 + (i % 5) * 34}
                      y={1007 + Math.floor(i / 5) * 21}
                      color="#774325"
                      angle={i * 31}
                    />
                  ))}
                </g>
              )}
            </g>
            <ellipse
              cx={580}
              cy={986}
              rx={100}
              ry={25}
              fill="#304d3b"
              stroke={`url(#${id}-brass)`}
              strokeWidth={11}
            />
            {loading && <ellipse cx={580} cy={986} rx={82} ry={16} fill="#c2b58a" opacity={0.25} />}
            <path
              d="M562 1224H598L592 1251H568Z"
              fill={`url(#${id}-brass)`}
              stroke="#8e663a"
              strokeWidth={3}
            />
            {p.phase !== "grounds" && (
              <g transform="translate(580 1310)">
                <CoffeeGroundCup progress={p.grindProgress} />
              </g>
            )}
            {active && (
              <g data-testid="coffee-powder-stream" pointerEvents="none">
                {Array.from({ length: 9 }, (_, i) => (
                  <circle
                    key={i}
                    cx={574 + (i % 3) * 5}
                    cy={1244}
                    r={2 + (i % 2)}
                    fill="#70452b"
                    className="coffee-ground-fall"
                    style={{ animationDelay: `${i * -0.08}s` }}
                  />
                ))}
              </g>
            )}
          </g>
          {(grinding || p.phase === "grounds") && (
            <g
              role="slider"
              aria-label="研磨机摇杆"
              aria-describedby="origin-key-help"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(p.grindProgress * 100)}
              aria-valuetext={`已研磨 ${Math.round(p.grindProgress * 100)}%，左右滑动摇杆`}
              aria-orientation="horizontal"
              tabIndex={grinding ? 0 : -1}
              aria-disabled={!grinding}
              className="origin-object coffee-crank"
              {...p.handlers}
            >
              <path
                d={`M${COFFEE_CRANK.x} ${COFFEE_CRANK.y}L${knob.x} ${knob.y}`}
                stroke="#655c43"
                strokeWidth={14}
                strokeLinecap="round"
              />
              <path
                d={`M${COFFEE_CRANK.x + 3} ${COFFEE_CRANK.y - 5}L${knob.x + 3} ${knob.y - 5}`}
                stroke="#e9d8ae"
                strokeWidth={5}
                strokeLinecap="round"
              />
              <circle
                cx={COFFEE_CRANK.x}
                cy={COFFEE_CRANK.y}
                r={14}
                fill="#d2ad68"
                stroke="#795b35"
                strokeWidth={4}
              />
              <ellipse
                cx={knob.x}
                cy={knob.y}
                rx={30}
                ry={23}
                fill={`url(#${id}-wood)`}
                stroke="#785737"
                strokeWidth={4}
              />
              <path
                d={`M${knob.x - 16} ${knob.y - 4}q16-8 32 0`}
                fill="none"
                stroke="#f4d7a0"
                strokeWidth={3}
              />
              <ellipse cx={knob.x} cy={knob.y} rx={51} ry={45} fill="transparent" />
            </g>
          )}
          {grinding && (
            <g
              role="progressbar"
              aria-label="研磨进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(p.grindProgress * 100)}
            >
              <rect x={470} y={1430} width={220} height={10} rx={5} fill="#d5c7a8" />
              <rect
                x={470}
                y={1430}
                width={220 * p.grindProgress}
                height={10}
                rx={5}
                fill="#815537"
              />
            </g>
          )}
          {p.phase === "grounds" && (
            <g className="coffee-grounds-ready" pointerEvents="none">
              <circle cx={710} cy={1275} r={27} fill="#387967" />
              <path
                d="M696 1274l10 10 19-21"
                stroke="#fff7de"
                strokeWidth={5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}
        </g>
      )}
      {p.phase === "grounds" && (
        <g data-testid="coffee-brew-handoff" pointerEvents="none">
          <g className="coffee-filter-arrive">
            <CoffeeBrewStation grounds={p.handoffProgress} />
          </g>
          <g className="coffee-kettle-arrive">
            <CoffeeRestingKettle />
          </g>
          <g className="coffee-accessories-arrive">
            <BrewAccessories />
          </g>
          <g className="coffee-ground-cup-travel">
            <CoffeeGroundCup progress={1 - p.handoffProgress} />
          </g>
          {p.handoffProgress > 0 && p.handoffProgress < 1 && (
            <g data-layer="coffee-grounds-to-filter">
              {Array.from({ length: 18 }, (_, i) => (
                <circle
                  key={i}
                  cx={325 + (i % 3) * 3}
                  cy={885}
                  r={1.6 + (i % 2) * 0.5}
                  fill="#70452b"
                  className="coffee-filter-ground-fall"
                  style={{ animationDelay: `${-i * 0.035}s` }}
                />
              ))}
            </g>
          )}
        </g>
      )}
      {loading && (
        <>
          <ellipse
            className="coffee-target-guide"
            cx={target.x}
            cy={target.y}
            rx={95}
            ry={30}
            fill="#fff7c8"
            fillOpacity={0.15}
            stroke="#faf0b0"
            strokeWidth={4}
            strokeDasharray="10 9"
            pointerEvents="none"
          />
          <g
            role="button"
            aria-label={roaster ? "倾倒生豆" : "倒入熟豆"}
            aria-describedby="origin-key-help"
            tabIndex={0}
            className="origin-object"
            transform={`translate(${p.position.x} ${p.position.y})`}
            {...p.handlers}
          >
            <ellipse rx={180} ry={95} fill="transparent" />
            <CoffeeTray>
              <CoffeeBeanPile roasted={!roaster} />
            </CoffeeTray>
          </g>
        </>
      )}
      {dropping && (
        <g pointerEvents="none">
          <g transform={`translate(${p.position.x} ${p.position.y})`}>
            <g
              className="coffee-dish-tip"
              style={
                {
                  "--dish-x": `${target.x - 120 - p.position.x}px`,
                  "--dish-y": `${target.y - 130 - p.position.y}px`,
                } as CSSProperties
              }
            >
              <CoffeeTray>
                <g className="coffee-dish-beans">
                  <CoffeeBeanPile roasted={!roaster} />
                </g>
              </CoffeeTray>
            </g>
          </g>
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i} transform={`translate(${target.x - 20 + (i % 3) * 17} ${target.y - 100})`}>
              <g className="coffee-bean-drop" style={{ animationDelay: `${0.4 + i * 0.065}s` }}>
                <Bean x={0} y={0} color={roaster ? "#a0a565" : "#774325"} angle={i * 43} />
              </g>
            </g>
          ))}
        </g>
      )}
    </g>
  );
}
