import { useRef, type CSSProperties } from "react";
import { usePandanGesture } from "./use-pandan-gesture";
import {
  PandanCup,
  PandanKettle,
  PandanSieve,
  PandanSprite,
  PandanFilterStream,
} from "./pandan-art";
import { PANDAN_LAYOUT, PANDAN_SPOUT, PANDAN_FILTER_KETTLE_SCALE } from "./pandan-layout";
import { TeaTableSetting } from "./tea-table-setting";
import { PandanJuiceScene } from "./pandan-juice-scene";
import { PandanCrackScene } from "./pandan-crack-scene";
import { FarmDragGuide } from "./farm-drag-guide";

export function PandanScene({
  index,
  action,
  onComplete,
  completed = false,
}: {
  index: number;
  action: string;
  onComplete: (signal: AbortSignal) => Promise<void>;
  completed?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const g = usePandanGesture(index, svg, onComplete, completed);
  const harvest = index === 0 || index === 3;
  const pour = index === 2 || index === 6;
  const coconut = (index >= 3 && index <= 5) || (index === 6 && g.active === 1);
  const position = g.position;
  const kettleScale = index === 2 ? PANDAN_FILTER_KETTLE_SCALE : 1;
  const spout = {
    x: position.x + PANDAN_SPOUT.x * kettleScale,
    y: position.y + PANDAN_SPOUT.y * kettleScale,
  };
  const total = g.amounts[0] + g.amounts[1];
  const currentAction = index === 6 ? `倒入${g.active ? "椰奶" : "斑兰原液"}` : action;
  return (
    <svg
      ref={svg}
      className="pandan-stage"
      viewBox="0 0 862 1824"
      data-testid="pandan-stage"
      data-scene={index}
      data-accepted={g.accepted}
      data-interacting={g.holding || g.accepted}
      data-pouring={g.pouring}
      data-pandan-ml={g.amounts[0].toFixed(2)}
      data-coconut-ml={g.amounts[1].toFixed(2)}
      data-active-liquid={g.active}
      aria-label={action}
    >
      {!harvest && <TeaTableSetting entering={index === 1 || index === 4} staggerShrubs />}
      {index === 1 && <PandanJuiceScene gesture={g} action={action} />}
      {index === 5 && (
        <PandanJuiceScene gesture={g} action={action} coconut completed={completed} />
      )}
      {index === 4 && <PandanCrackScene gesture={g} action={action} />}
      {harvest && (
        <>
          {index === 3 && (
            <g
              data-layer="coconut-rear-basket"
              className={g.accepted ? "tea-harvest-basket is-leaving" : undefined}
            >
              <defs>
                <radialGradient id="coconut-basket-shadow" cx="38%" cy="37%" r="67%">
                  <stop offset="0" stopColor="#8b531e" stopOpacity=".4" />
                  <stop offset=".45" stopColor="#976024" stopOpacity=".29" />
                  <stop offset=".78" stopColor="#a76c2a" stopOpacity=".15" />
                  <stop offset="1" stopColor="#a76c2a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="coconut-basket-contact">
                  <stop offset="0" stopColor="#80501e" stopOpacity=".48" />
                  <stop offset=".6" stopColor="#80501e" stopOpacity=".32" />
                  <stop offset="1" stopColor="#80501e" stopOpacity="0" />
                </radialGradient>
                <filter id="coconut-shadow-soft-edge" x="-10%" y="-30%" width="120%" height="160%">
                  <feGaussianBlur stdDeviation="3" />
                </filter>
              </defs>
              {/* A connected body silhouette projects down-right from the actual basket footprint. */}
              <g pointerEvents="none" data-layer="coconut-basket-grounding">
                <path
                  d="M405 1466 C425 1435 568 1426 655 1441 C704 1449 751 1470 773 1492 C803 1523 747 1545 671 1548 C577 1551 482 1525 433 1501 C411 1490 398 1478 405 1466Z"
                  fill="url(#coconut-basket-shadow)"
                  filter="url(#coconut-shadow-soft-edge)"
                />
                <ellipse cx={533} cy={1493} rx={132} ry={19} fill="url(#coconut-basket-contact)" />
              </g>
              <image
                href="/art/agriculture/pandan/coconut-basket-outlined.webp"
                x={365}
                y={1293.5}
                width={330}
                height={220}
              />
            </g>
          )}
          {/* Enlarge the whole palm, including its attached fruit, in front of the rear basket. */}
          <g className={g.accepted ? "tea-harvest-tree is-leaving" : undefined}>
            <g transform={index === 3 ? "translate(-205 -1000) scale(1.8)" : undefined}>
              {index === 0 && (
                <g pointerEvents="none" data-layer="pandan-ground-contact">
                  <defs>
                    <radialGradient id="pandan-root-shadow">
                      <stop offset="0" stopColor="#886123" stopOpacity=".38" />
                      <stop offset=".55" stopColor="#a87327" stopOpacity=".2" />
                      <stop offset="1" stopColor="#ba842f" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <ellipse cx={296} cy={1335} rx={104} ry={23} fill="url(#pandan-root-shadow)" />
                  <ellipse cx={296} cy={1332} rx={39} ry={7} fill="#956b27" opacity={0.2} />
                </g>
              )}
              <PandanSprite
                name={index === 0 ? "plant" : "palm-fruited"}
                x={index === 0 ? 15 : 40}
                y={index === 0 ? 820 : 770}
                width={index === 0 ? 550 : 520}
                height={index === 0 ? 572 : 700}
              />
            </g>
          </g>
          {index === 0 && (
            <g className={g.accepted ? "tea-harvest-basket is-leaving" : undefined}>
              <image
                href="/art/agriculture/lychee/basket.png"
                x={index === 0 ? 345 : 435}
                y={index === 0 ? 1280 : 1320}
                width={index === 0 ? 465 : 390}
                height={index === 0 ? 420 : 350}
              />
            </g>
          )}
        </>
      )}
      {index === 2 && (
        <g className="pandan-filter-kettle-entry" pointerEvents="none">
          <defs>
            <radialGradient id="pandan-kettle-contact">
              <stop offset="0" stopColor="#70401c" stopOpacity=".65" />
              <stop offset=".65" stopColor="#825023" stopOpacity=".45" />
              <stop offset="1" stopColor="#98602b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pandan-kettle-cast" x1="0" y1="0" x2=".7" y2="1">
              <stop stopColor="#875025" stopOpacity=".38" />
              <stop offset=".7" stopColor="#a4672c" stopOpacity=".23" />
              <stop offset="1" stopColor="#ac7434" stopOpacity="0" />
            </linearGradient>
            <filter id="pandan-kettle-shadow-edge" x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="2" />
            </filter>
          </defs>
          <g
            className={`pandan-kettle-shadow${g.accepted ? "is-resting" : g.holding ? "is-lifted" : ""}`}
          >
            {/* Match the sprite's opaque base (about y=1298), not its padded image bounds. */}
            <path
              d="M566 1272 Q657 1255 753 1277 C784 1285 820 1303 830 1317 C837 1334 776 1344 712 1335 C655 1328 603 1307 566 1290Z"
              fill="url(#pandan-kettle-cast)"
              filter="url(#pandan-kettle-shadow-edge)"
            />
            <ellipse cx={666} cy={1293} rx={106} ry={14} fill="url(#pandan-kettle-contact)" />
          </g>
        </g>
      )}
      {g.pouring && index !== 2 && (
        <g pointerEvents="none" data-layer="pandan-stream">
          <path
            d={`M${spout.x} ${spout.y}C${spout.x - 24} ${spout.y + 15} ${spout.x - 20} ${spout.y + 45} ${spout.x} ${index === 2 ? 1150 : 1190}`}
            fill="none"
            stroke={coconut ? "#fff6df" : "#8cb759"}
            strokeWidth={9}
            strokeLinecap="round"
          />
          {index === 2 && <path d="M365 1243v17" stroke="#8cb759" strokeWidth={6} />}
        </g>
      )}
      {index === 6 && !g.accepted && (
        <g transform="translate(155 1320) scale(.7)" opacity={0.78} pointerEvents="none">
          <PandanKettle coconut={g.active === 0} />
          <text x={0} y={115} textAnchor="middle" fontSize={29} fill="#28695e">
            {g.active === 0 ? "椰奶 · 待加入" : "斑兰 · 120 ml"}
          </text>
        </g>
      )}
      {(!g.accepted || harvest || index === 2) && index !== 1 && index !== 4 && index !== 5 && (
        <g
          className={
            harvest && g.accepted
              ? "tea-harvest-basket is-leaving pandan-harvest-exit"
              : index === 2
                ? "pandan-filter-kettle-entry"
                : undefined
          }
        >
          <g
            className={
              harvest && g.accepted
                ? `pandan-object ${index === 0 ? "pandan-tuft-landing" : "pandan-coconut-landing"}`
                : index === 2 && g.accepted
                  ? "pandan-object pandan-kettle-return"
                  : "pandan-object"
            }
            style={
              harvest || index === 2
                ? ({
                    "--drop-x": `${position.x}px`,
                    "--drop-y": `${position.y}px`,
                    "--rest-x": `${PANDAN_LAYOUT[index].start.x}px`,
                    "--rest-y": `${PANDAN_LAYOUT[index].start.y}px`,
                  } as CSSProperties)
                : undefined
            }
            transform={`translate(${position.x} ${position.y})`}
            role="button"
            tabIndex={g.accepted ? -1 : 0}
            aria-label={currentAction}
            aria-describedby="pandan-key-help"
            data-testid="pandan-object"
            data-holding={g.holding}
            {...g.handlers}
          >
            <title>{currentAction}</title>
            <rect
              x={index === 0 ? -170 : index === 3 ? -50 : -140}
              y={index === 0 ? -180 : index === 3 ? -55 : pour ? -250 : -150}
              width={index === 0 ? 340 : index === 3 ? 100 : 280}
              height={index === 0 ? 360 : index === 3 ? 110 : pour ? 340 : 300}
              fill="transparent"
            />
            {harvest && (
              <PandanSprite
                name={index === 0 ? "harvest-tuft" : "coconut"}
                x={index === 0 ? -149 : -43}
                y={index === 0 ? -198 : -50}
                width={index === 0 ? 330 : 86}
                height={index === 0 ? 350 : 100}
              />
            )}
            {pour && (
              <g transform={`scale(${kettleScale})`}>
                <PandanKettle coconut={coconut} tilted={g.pouring} />
              </g>
            )}
            {index === 6 && (
              <g pointerEvents="none">
                <rect x={-110} y={-315} width={220} height={50} rx={18} fill="#fff8de" />
                <text x={0} y={-280} textAnchor="middle" fontSize={28} fill="#285d53">
                  {Math.round(g.amounts[g.active])} / 120 ml
                </text>
              </g>
            )}
          </g>
        </g>
      )}
      {/* The sieve and receiving cup sit in front of the pouring kettle. */}
      {pour && (
        <g className={index === 2 ? "pandan-filter-cup-entry" : undefined}>
          <g transform={index === 2 ? "translate(54.75 129) scale(.85)" : undefined}>
            <PandanCup
              ml={index === 2 ? g.amounts[0] * 2 : total}
              coconutMl={g.amounts[1]}
              filtering={index === 2}
              marks={index === 6}
              pouring={g.pouring}
              streamX={index === 2 ? 365 : spout.x}
            />
          </g>
          {index === 2 && (
            <g className={g.accepted ? "pandan-sieve-exit" : undefined} pointerEvents="none">
              <PandanSieve />
              {/* Pour onto the visible mesh; only the near rim occludes the stream. */}
              {g.pouring && <PandanFilterStream spout={spout} />}
              {g.pouring && <PandanSieve front />}
            </g>
          )}
        </g>
      )}
      {index === 3 && g.accepted && (
        <g className="tea-harvest-basket is-leaving" pointerEvents="none">
          {/* The original basket front occludes the same coconut as it settles inside. */}
          {/* Follow the inner lip of this exact sprite, including its raised side edges. */}
          <defs>
            <clipPath id="coconut-basket-front">
              <path d="M372 1370 C392 1399 452 1412 530 1412 C608 1412 668 1399 688 1370 L695 1514 H365 V1370Z" />
            </clipPath>
          </defs>
          <image
            href="/art/agriculture/pandan/coconut-basket-outlined.webp"
            x={365}
            y={1293.5}
            width={330}
            height={220}
            clipPath="url(#coconut-basket-front)"
          />
        </g>
      )}
      {index === 0 && (
        <g
          className={g.accepted ? "tea-harvest-tree is-leaving" : undefined}
          pointerEvents="none"
          data-layer="pandan-root-front"
        >
          {/* Reuse the plant's own crown to tuck the movable tuft into its rooted base. */}
          <defs>
            <linearGradient id="pandan-root-reveal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="white" stopOpacity="0" />
              <stop offset=".32" stopColor="white" />
            </linearGradient>
            <mask
              id="pandan-root-mask"
              maskUnits="userSpaceOnUse"
              x="210"
              y="1255"
              width="170"
              height="110"
            >
              <rect x="210" y="1255" width="170" height="110" fill="url(#pandan-root-reveal)" />
            </mask>
          </defs>
          <PandanSprite
            name="plant"
            x={15}
            y={820}
            width={550}
            height={572}
            mask="url(#pandan-root-mask)"
          />
        </g>
      )}
      {index === 0 && g.accepted && (
        <g className="tea-harvest-basket is-leaving pandan-harvest-exit" pointerEvents="none">
          {/* Reuse the basket's front so the same dragged leaves settle behind its rim. */}
          <defs>
            <clipPath id="pandan-basket-front">
              <path d="M345 1450 Q577.5 1570 810 1450 V1700 H345Z" />
            </clipPath>
          </defs>
          <image
            href="/art/agriculture/lychee/basket.png"
            x={345}
            y={1280}
            width={465}
            height={420}
            clipPath="url(#pandan-basket-front)"
          />
        </g>
      )}
      {!g.accepted &&
        !g.holding &&
        !pour &&
        index !== 0 &&
        index !== 3 &&
        index !== 4 &&
        index !== 1 &&
        index !== 5 && (
          <ellipse
            pointerEvents="none"
            cx={PANDAN_LAYOUT[index].target.x}
            cy={PANDAN_LAYOUT[index].target.y}
            rx={65}
            ry={25}
            fill="none"
            stroke="#fff5b6"
            strokeWidth={5}
            strokeDasharray="6 12"
            opacity={0.75}
          />
        )}
      <FarmDragGuide
        from={pour ? spout : position}
        to={pour ? { x: 365, y: index === 2 ? 1110 : 1190 } : PANDAN_LAYOUT[index].target}
        visible={index !== 4 && g.holding && !g.accepted && !g.pouring}
      />
      {index === 6 && (
        <text
          x={365}
          y={1555}
          textAnchor="middle"
          fontSize={29}
          fill="#27655b"
          data-testid="pandan-volume"
        >
          {g.accepted ? "斑兰椰奶 · 240 ml" : `杯中 ${Math.round(total)} / 240 ml · 1∶1`}
        </text>
      )}
    </svg>
  );
}
