import { useId, type ReactNode } from "react";
import type { PandanPart, PandanStep } from "@/src/domain/agriculture/pandan-flow";
import { CoffeeSeedBasin } from "./coffee-containers";
import { TeaTableSetting, TeaTableForeground } from "./tea-table-setting";
import {
  Bag,
  Blender,
  Board,
  Coconut,
  CoconutPieces,
  Contact,
  Fridge,
  IceWater,
  Jug,
  LeafSegments,
  PandanLeaf,
  PandanPlant,
  Pot,
  Stream,
  Tool,
  COCONUT_WHITE,
  MILK_GREEN,
  PANDAN_GREEN,
} from "./pandan-art";
import type { PandanAction } from "./use-pandan-action";
import { PandanCutScene } from "./pandan-cut-scene";
import { ICE_WATER_REST, iceWaterSpout, iceWaterFill } from "./pandan-water-layout";
import { PANDAN_POT_SURFACE, pandanJuiceSpout } from "./pandan-juice-layout";
import {
  PANDAN_GLASS_RIM,
  PANDAN_SERVING_REST,
  pandanServingSurface,
} from "./pandan-serving-layout";

function Basin({
  children,
  x = 430,
  y = 1280,
  scale = 1.5,
  water,
}: {
  children?: ReactNode;
  x?: number;
  y?: number;
  scale?: number;
  water?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <CoffeeSeedBasin water={water}>
        <g transform="translate(0 -39)">{children}</g>
      </CoffeeSeedBasin>
    </g>
  );
}
function SmallDish({
  sugar = false,
  salt = false,
  x = 220,
  y = 1330,
}: {
  sugar?: boolean;
  salt?: boolean;
  x?: number;
  y?: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <Contact y={30} width={72} />
      <path d="M-70-5Q-53 63 54 32L71-5" fill="#d3e2c1" stroke="#72907a" strokeWidth="3" />
      <ellipse cy={-5} rx={71} ry={26} fill="#f2edd5" stroke="#72907a" strokeWidth="3" />
      {(sugar || salt) && (
        <path
          d={sugar ? "M-46-7Q-20-47 6-28Q28-39 47-4Q0 19-46-7Z" : "M-24-8Q0-29 26-6Q0 6-24-8Z"}
          fill="#fffbee"
          stroke="#dad2b6"
          strokeWidth="1.5"
        />
      )}
    </g>
  );
}
function PandanGarden() {
  const id = useId();
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#d9d798" />
          <stop offset=".5" stopColor="#e4cc8b" />
          <stop offset="1" stopColor="#cfb57f" />
        </linearGradient>
      </defs>
      <path d="M0 970Q250 950 420 1005T862 955V1824H0Z" fill={`url(#${id})`} />
      <path
        d="M0 1018Q180 958 332 1012T650 998T862 1003"
        fill="none"
        stroke="#9cb26a"
        strokeWidth="26"
        opacity=".55"
      />
      {[80, 315, 580, 775].map((x, i) => (
        <g key={x} transform={`translate(${x} ${970 + (i % 2) * 45}) scale(.23)`}>
          <PandanPlant />
        </g>
      ))}
      <path
        d="M0 1150Q431 1100 862 1140M0 1530Q380 1460 862 1530"
        stroke="#af9b6d"
        strokeWidth="2"
        opacity=".2"
        fill="none"
      />
      <g fill="#6eaa6c" opacity=".45">
        {[110, 370, 760].map((x, i) => (
          <path
            key={x}
            d={`M${x} ${1510 + i * 50}q-17-39-40-40q13 34 40 40q13-36 39-42q-7 40-39 42Z`}
          />
        ))}
      </g>
    </g>
  );
}
export function PandanServingGlass({ amount = 1 }: { amount?: number }) {
  const clip = useId();
  const surface = pandanServingSurface(amount);
  return (
    <g data-layer="pandan-serving-glass">
      <defs>
        <clipPath id={clip}>
          <path d="M498 1210L518 1417Q574 1444 632 1417L650 1210Z" />
        </clipPath>
      </defs>
      <g transform="translate(574 1430)">
        <Contact y={7} width={103} />
      </g>
      <ellipse
        cx={574}
        cy={1451}
        rx={108}
        ry={21}
        fill="#488e7b"
        stroke="#367264"
        strokeWidth="3"
      />
      <path
        d="M649 1245Q722 1221 712 1324Q710 1375 640 1361"
        fill="none"
        stroke="#729688"
        strokeWidth="14"
      />
      <path
        d="M498 1210L518 1417Q574 1450 632 1417L650 1210Z"
        fill="#e2efdb"
        fillOpacity=".6"
        stroke="#779486"
        strokeWidth="4"
      />
      <g clipPath={`url(#${clip})`}>
        {amount > 0 && (
          <>
            <path d={`M490 ${surface.y}H655V1450H490Z`} fill={MILK_GREEN} />
            <ellipse
              data-layer="pandan-serving-surface"
              cx={surface.x}
              cy={surface.y}
              rx={75}
              ry={16}
              fill="#e1eab5"
            />
          </>
        )}
      </g>
      <ellipse
        data-testid="pandan-glass-rim"
        cx={PANDAN_GLASS_RIM.x}
        cy={PANDAN_GLASS_RIM.y}
        rx={76}
        ry={17}
        fill="none"
        stroke="#6f9180"
        strokeWidth="4"
      />
      <path
        d="M516 1235L530 1404"
        stroke="#fffde9"
        strokeWidth="7"
        opacity=".7"
        strokeLinecap="round"
      />
    </g>
  );
}
function Action({
  h,
  step,
  children,
  radius = 65,
  resting = false,
}: {
  h: PandanAction;
  step: PandanStep;
  children?: ReactNode;
  radius?: number;
  resting?: boolean;
}) {
  return (
    <g
      role="button"
      tabIndex={h.progress < 1 ? 0 : -1}
      aria-label={step.action}
      aria-disabled={h.progress >= 1}
      className="pandan-action"
      data-holding={h.holding}
      data-flowing={h.flowing}
      data-mode={step.mode}
      data-testid="pandan-action"
      transform={`translate(${h.position.x} ${h.position.y})`}
      {...h.bind}
    >
      <g
        className={
          !h.holding && !h.flowing && h.progress === 0 && !resting
            ? "pandan-natural-hint"
            : undefined
        }
      >
        {children}
      </g>
      <g>
        {step.id === "pick" ? (
          <ellipse cy={-60} rx={60} ry={165} fill="transparent" stroke="none" />
        ) : step.id === "water" ? (
          <ellipse cx={25} rx={130} ry={130} fill="transparent" stroke="none" />
        ) : step.id === "juice" || step.id === "serve" ? (
          <rect x={-82} y={-123} width={211} height={241} rx={18} fill="transparent" />
        ) : (
          <circle r={radius} fill="transparent" stroke="none" />
        )}
      </g>
    </g>
  );
}
export function PandanChoiceArt({
  pandanDone,
  coconutDone,
}: {
  pandanDone: boolean;
  coconutDone: boolean;
}) {
  return (
    <>
      <TeaTableSetting />
      <g transform="translate(230 1210) scale(.67)">
        <PandanPlant />
      </g>
      <g transform="translate(625 1340)">
        {coconutDone ? (
          <Jug color={COCONUT_WHITE} />
        ) : (
          <>
            <Contact y={109} width={110} />
            <Coconut />
          </>
        )}
      </g>
      {pandanDone && (
        <g transform="translate(270 1170) scale(.85)">
          <Jug color={PANDAN_GREEN} />
        </g>
      )}
      <g transform="translate(432 1590) rotate(-22) scale(.68)">
        <PandanLeaf />
      </g>
      <TeaTableForeground />
    </>
  );
}

export function PandanScene({
  part,
  step,
  h,
}: {
  part: PandanPart;
  step: PandanStep;
  h: PandanAction;
}) {
  const p = h.progress,
    green = part === "pandan",
    id = step.id,
    color = part === "blend" ? MILK_GREEN : green ? PANDAN_GREEN : COCONUT_WHITE;

  const machine = ["load", "water", "blend"].includes(id);
  const filtering = id === "filter" || id === "refilter";
  const pot = ["juice", "sugar", "salt", "stir", "cool"].includes(id);
  const chopping = (id === "cut" || id === "trim") && !(green && id === "cut");
  return (
    <>
      {id === "pick" ? <PandanGarden /> : <TeaTableSetting />}
      <g data-testid="pandan-scene-content" data-leaving={h.leaving}>
        {id === "pick" && (
          <>
            <g className="pandan-plant-enter" transform="translate(270 1130)">
              <PandanPlant picked={p} />
            </g>
            <Basin x={620} y={1380} scale={1.03}>
              <LeafSegments count={Math.floor(p * 3) * 2} whole />
            </Basin>
            {p < 1 && (
              <Action h={h} step={step} radius={100}>
                <g transform={h.position.x > 480 ? "rotate(74) scale(.42)" : undefined}>
                  <PandanLeaf />
                </g>
              </Action>
            )}
          </>
        )}
        {id === "wash" && (
          <>
            <Basin x={430} y={1270} scale={1.55} water={1 - p * 0.9}>
              <g transform={`translate(${h.holding ? (h.position.x - 430) * 0.35 : 0} 0)`}>
                <LeafSegments count={5} whole />
              </g>
              <g opacity={1 - p} fill="#a28f61">
                {Array.from({ length: 16 }, (_, i) => (
                  <circle
                    key={i}
                    cx={Math.sin(i * 7) * 112}
                    cy={Math.cos(i * 3) * 23}
                    r={2 + (i % 3)}
                  />
                ))}
              </g>
              {h.holding && (
                <g className="pandan-wash-ripples" fill="none" stroke="#f7f9db" strokeWidth="2">
                  <ellipse rx={95} ry={24} />
                  <ellipse rx={123} ry={35} />
                </g>
              )}
            </Basin>
            <g transform="translate(670 1060) scale(.68)">
              <IceWater />
            </g>
            <Action h={h} step={step} radius={185} resting />
          </>
        )}
        {green && id === "cut" && <PandanCutScene h={h} step={step} />}
        {chopping && (
          <>
            <g transform="translate(420 1260)">
              <Board>
                <g transform="translate(-18 0)">
                  {green ? (
                    <>
                      <g opacity={1 - p}>
                        <LeafSegments whole count={4} />
                      </g>
                      <LeafSegments count={Math.ceil(p * 18)} />
                    </>
                  ) : (
                    <>
                      <g opacity={1 - p}>
                        <CoconutPieces count={3} cut={false} skin={id === "trim" ? 1 - p : 0} />
                      </g>
                      <CoconutPieces count={Math.ceil(p * 15)} cut={id !== "trim"} skin={0} />
                    </>
                  )}
                </g>
              </Board>
            </g>
            <Basin x={650} y={1465} scale={0.6}>
              {id === "trim" && (
                <g fill="#9a714d">
                  {Array.from({ length: Math.ceil(p * 9) }, (_, i) => (
                    <path
                      key={i}
                      d={`M${(i % 4) * 25 - 45} ${Math.floor(i / 4) * 13 - 15}q14-10 23 2l-5 8q-14-10-19 0Z`}
                    />
                  ))}
                </g>
              )}
            </Basin>
            <Action h={h} step={step}>
              <Tool kind="knife" moving={h.holding} />
            </Action>
          </>
        )}
        {machine && (
          <>
            <g className="pandan-station-enter" transform="translate(580 1010)">
              <Blender
                green={green}
                loaded={id !== "load" || p > 0.35}
                water={id === "load" ? 0 : id === "water" ? p : 1}
                progress={id === "blend" ? p : 0}
                running={id === "blend" && h.flowing}
                open={id !== "blend"}
              />
            </g>
            {id !== "load" && <Basin x={235} y={1420} scale={0.75} />}
            {id === "load" && (
              <>
                <Action h={h} step={step} radius={120}>
                  <g
                    className={p >= 1 ? "pandan-tray-return" : undefined}
                    transform={p > 0 ? "rotate(50) scale(.85)" : "scale(.85)"}
                  >
                    <CoffeeSeedBasin>
                      <g opacity={Math.max(0, 1 - p * 2)} transform="translate(0 -39)">
                        {green ? <LeafSegments /> : <CoconutPieces />}
                      </g>
                    </CoffeeSeedBasin>
                  </g>
                </Action>
                {p > 0 && p < 0.6 && (
                  <g transform="translate(585 940) scale(.35)">
                    <g className="pandan-material-fall">
                      {green ? <LeafSegments count={8} /> : <CoconutPieces count={6} />}
                    </g>
                  </g>
                )}
              </>
            )}
            {id === "water" && (
              <>
                <g
                  transform={`translate(${ICE_WATER_REST.x} ${ICE_WATER_REST.y})`}
                  opacity={h.holding ? 0.15 : 1}
                >
                  <Contact y={117} width={87} />
                </g>
                <Action h={h} step={step} radius={120}>
                  <IceWater fill={iceWaterFill(p)} tilt={h.waterTilt} lifted />
                </Action>
                {h.flowing && Math.abs(h.waterTilt) >= 15 && (
                  <Stream
                    from={iceWaterSpout(h.position, h.waterTilt)}
                    to={{ x: 580, y: 1190 - p * 220 }}
                    color="#d6eee0"
                  />
                )}
              </>
            )}
            {id === "blend" && (
              <>
                <g transform={`translate(${ICE_WATER_REST.x} ${ICE_WATER_REST.y})`}>
                  <IceWater fill={iceWaterFill(1)} />
                </g>
                <Action h={h} step={step} radius={43} resting />
              </>
            )}
          </>
        )}
        {filtering && (
          <>
            <Basin x={230} y={1370} scale={0.66}>
              {p > 0.1 &&
                (green ? (
                  <LeafSegments count={Math.ceil(p * 9)} />
                ) : (
                  <CoconutPieces count={Math.ceil(p * 5)} />
                ))}
            </Basin>
            <g transform="translate(430 1390) scale(1.15)">
              <Jug fill={p} color={color} />
            </g>
            <g transform="translate(715 1360) scale(.52)">
              {id === "refilter" ? (
                <Pot empty />
              ) : (
                <Blender green={green} loaded={false} water={0} />
              )}
            </g>
            <Action h={h} step={step} radius={110}>
              <Bag green={part !== "coconut"} squeeze={h.holding ? 0.85 : p * 0.25} />
            </Action>
            {p > 0 && p < 1 && (
              <Stream
                from={{ x: h.position.x, y: h.position.y + 151 }}
                to={{ x: 430, y: 1390 + (82 - p * 145) * 1.15 }}
                color={color}
              />
            )}
          </>
        )}
        {["pierce", "drain", "crack", "flesh"].includes(id) && (
          <>
            <g transform="translate(405 1280)">
              <Board>
                {id !== "drain" && (
                  <g transform="translate(-10 -35)">
                    <Coconut
                      open={id === "flesh" || (id === "crack" && p >= 1)}
                      split={id === "crack" ? p : 0}
                      hole={id === "pierce" && p > 0.5}
                      meat={id === "flesh" ? 1 - p : 1}
                    />
                  </g>
                )}
              </Board>
            </g>
            {id === "drain" && (
              <>
                <g transform="translate(640 1260) scale(.8)">
                  <Jug fill={p} color="#d5e6d2" />
                </g>
                <Action h={h} step={step} radius={120}>
                  <g transform={p > 0 ? "rotate(60)" : undefined}>
                    <Coconut hole />
                  </g>
                </Action>
                {p > 0 && p < 1 && (
                  <Stream
                    from={{ x: h.position.x + 76, y: h.position.y - 17 }}
                    to={{ x: 640, y: 1260 + (82 - p * 145) * 0.8 }}
                    color="#d5e6d2"
                  />
                )}
              </>
            )}
            {id !== "drain" && (
              <Action h={h} step={step} radius={75}>
                <g transform={`rotate(${id === "crack" ? -30 + p * 30 : -10})`}>
                  <Tool
                    key={Math.ceil(p * 3)}
                    kind={id === "flesh" ? "spoon" : "hammer"}
                    moving={h.holding || (id !== "flesh" && p > 0)}
                  />
                </g>
              </Action>
            )}
            {id === "flesh" && (
              <Basin x={660} y={1460} scale={0.65}>
                <CoconutPieces count={Math.ceil(p * 7)} skin={1} cut={false} />
              </Basin>
            )}
            {id !== "drain" && (
              <g transform="translate(190 1460) scale(.6)">
                <Jug fill={id === "pierce" ? 0 : 1} color="#d5e6d2" />
              </g>
            )}
          </>
        )}
        {pot && (
          <>
            <g className="pandan-station-enter" transform="translate(555 1260)">
              <Pot
                green={id === "juice" ? p : 1}
                heat={id === "stir" || (id === "cool" && p === 0)}
                stirred={(id === "stir" && p > 0.8) || id === "cool"}
                sugar={id === "sugar" ? p > 0.3 : ["salt", "stir"].includes(id)}
              />
            </g>
            {id !== "juice" && (
              <g transform="translate(190 1080) scale(.72)">
                <Jug color={PANDAN_GREEN} fill={0} />
              </g>
            )}
            <SmallDish
              sugar={(id !== "juice" && id !== "sugar") || (id === "sugar" && p === 0)}
              x={215}
              y={1350}
            />
            <SmallDish salt={id !== "salt" || p === 0} x={220} y={1480} />
            {id === "juice" && (
              <>
                <g transform="translate(220 1170)" pointerEvents="none">
                  <Contact y={105} width={80} />
                </g>
                <Action h={h} step={step} radius={100}>
                  <g transform={`rotate(${h.pourTilt})`}>
                    <Jug color={PANDAN_GREEN} fill={1 - p} lifted />
                  </g>
                </Action>
                {p > 0 && p < 1 && (
                  <Stream
                    from={pandanJuiceSpout(h.position, h.pourTilt)}
                    to={PANDAN_POT_SURFACE}
                    color={PANDAN_GREEN}
                  />
                )}
              </>
            )}
            {(id === "sugar" || id === "salt") && (
              <>
                <Action h={h} step={step}>
                  <g transform={p > 0 ? "rotate(110)" : "rotate(28)"}>
                    <Tool kind="spoon" />
                    {p < 0.8 && (
                      <ellipse cy={-4} rx={id === "salt" ? 10 : 20} ry={12} fill="#fffbe8" />
                    )}
                  </g>
                </Action>
                {p > 0 && p < 0.8 && (
                  <g className="pandan-material-fall" fill="#fffbe8">
                    {Array.from({ length: id === "salt" ? 6 : 16 }, (_, i) => (
                      <circle
                        key={i}
                        cx={508 + Math.sin(i * 4) * 17}
                        cy={1130 + i * 7}
                        r={id === "salt" ? 2 : 3}
                      />
                    ))}
                  </g>
                )}
              </>
            )}
            {id === "stir" && (
              <Action h={h} step={step} radius={100}>
                <g transform="rotate(156)">
                  <Tool kind="spoon" moving={h.holding} />
                </g>
              </Action>
            )}
            {id === "cool" && <Action h={h} step={step} radius={40} resting />}
          </>
        )}
        {id === "chill" && (
          <>
            <g transform="translate(620 1180)">
              <Fridge open={p < 0.92} />
            </g>
            {p < 0.92 && (
              <Action h={h} step={step} radius={105}>
                <Jug color={MILK_GREEN} lid />
              </Action>
            )}
            {p >= 0.92 && (
              <g transform="translate(620 1030)">
                <circle r={57} fill="#f5edcc" stroke="#69856a" strokeWidth="4" />
                <path
                  d="M0-35V0L24 17"
                  fill="none"
                  stroke="#648462"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="pandan-clock-hand"
                />
                <text y={93} textAnchor="middle" fill="#506f54" fontSize={27}>
                  冷藏静置 1 小时
                </text>
              </g>
            )}
            <g transform="translate(225 1500) rotate(-50) scale(.6)">
              <PandanLeaf />
            </g>
          </>
        )}
        {id === "serve" && (
          <>
            <PandanServingGlass amount={p} />
            <Basin x={200} y={1470} scale={0.65}>
              <LeafSegments count={3} whole />
            </Basin>
            <g
              transform={`translate(${PANDAN_SERVING_REST.x} ${PANDAN_SERVING_REST.y})`}
              pointerEvents="none"
            >
              <Contact y={105} width={80} />
            </g>
            <Action h={h} step={step} radius={110}>
              <g
                className={p >= 1 ? "pandan-serve-return" : undefined}
                transform={`rotate(${h.pourTilt})`}
              >
                <Jug color={MILK_GREEN} fill={1 - p} lifted />
              </g>
            </Action>
            {p > 0 && p < 1 && (
              <Stream
                from={pandanJuiceSpout(h.position, h.pourTilt)}
                to={pandanServingSurface(p)}
                color={MILK_GREEN}
              />
            )}
          </>
        )}
      </g>
      <TeaTableForeground />
    </>
  );
}
