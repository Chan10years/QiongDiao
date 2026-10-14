import { useRef } from "react";
import { usePandanGesture } from "./use-pandan-gesture";
import { PandanCup, PandanKettle, PandanSieve, PandanSprite } from "./pandan-art";
import { PANDAN_LAYOUT, PANDAN_SPOUT } from "./pandan-layout";
import { MaterialDish } from "./origin-art";
import { TeaTableSetting } from "./tea-table-setting";
import { LycheeJuicer } from "./lychee-juice-art";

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
  const processing = index === 1 || index === 5;
  const pour = index === 2 || index === 6;
  const coconut = (index >= 3 && index <= 5) || (index === 6 && g.active === 1);
  const position = g.position;
  const spout = { x: position.x + PANDAN_SPOUT.x, y: position.y + PANDAN_SPOUT.y };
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
      data-pouring={g.pouring}
      data-pandan-ml={g.amounts[0].toFixed(2)}
      data-coconut-ml={g.amounts[1].toFixed(2)}
      data-active-liquid={g.active}
      aria-label={action}
    >
      {!harvest && <TeaTableSetting />}
      {harvest && (
        <>
          <PandanSprite
            name={index === 0 ? "plant" : "palm"}
            x={15}
            y={index === 0 ? 900 : 700}
            width={530}
            height={index === 0 ? 540 : 760}
          />
          <image
            href="/art/agriculture/lychee/basket.png"
            x={480}
            y={1220}
            width={355}
            height={320}
          />
          {g.accepted && (
            <PandanSprite
              name={index === 0 ? "leaves" : "coconut"}
              x={550}
              y={1250}
              width={190}
              height={145}
            />
          )}
        </>
      )}
      {processing && !g.accepted && (
        <g transform="translate(70 260) scale(.85)">
          <LycheeJuicer />
        </g>
      )}
      {processing && g.accepted && (
        <>
          <PandanCup ml={240} coconutMl={index === 5 ? 240 : 0} />
          <text x={365} y={1510} textAnchor="middle" fontSize={32} fill="#1f6c62">
            {index === 5 ? "椰奶已备好" : "打浆结果"}
          </text>
        </>
      )}
      {index === 4 && (
        <g transform="translate(430 1310)">
          <MaterialDish />
        </g>
      )}
      {index === 4 && g.accepted && (
        <PandanSprite name="halves" x={205} y={1030} width={450} height={320} />
      )}
      {pour && (
        <PandanCup
          ml={index === 2 ? g.amounts[0] * 2 : total}
          coconutMl={g.amounts[1]}
          filtering={index === 2}
          marks={index === 6}
          pouring={g.pouring}
          streamX={index === 2 ? 365 : spout.x}
        />
      )}
      {index === 2 && <PandanSieve />}
      {g.pouring && (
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
      {!g.accepted && (
        <g
          className="pandan-object"
          transform={`translate(${position.x} ${position.y})`}
          role="button"
          tabIndex={0}
          aria-label={currentAction}
          aria-describedby="pandan-key-help"
          data-testid="pandan-object"
          data-holding={g.holding}
          {...g.handlers}
        >
          <title>{currentAction}</title>
          <rect
            x={-140}
            y={pour ? -250 : -150}
            width={280}
            height={pour ? 340 : 300}
            fill="transparent"
          />
          {harvest && (
            <PandanSprite
              name={index === 0 ? "leaves" : "coconut"}
              x={-110}
              y={-130}
              width={220}
              height={240}
            />
          )}
          {processing && (
            <>
              <MaterialDish>
                {index === 1 ? (
                  <g fill="#6c9e41" stroke="#3d732c" strokeWidth={2}>
                    {Array.from({ length: 12 }, (_, i) => (
                      <path
                        key={i}
                        transform={`translate(${-83 + (i % 4) * 45} ${-42 + Math.floor(i / 4) * 28}) rotate(${i % 2 ? 20 : -18})`}
                        d="M-20-8L17-5L22 8L-17 6Z"
                      />
                    ))}
                  </g>
                ) : (
                  <PandanSprite name="flesh" x={-120} y={-100} width={240} height={140} />
                )}
              </MaterialDish>
              <MaterialDish front />
            </>
          )}
          {index === 4 && (
            <PandanSprite name="coconut" x={-155} y={-155} width={310} height={310} />
          )}
          {pour && <PandanKettle coconut={coconut} tilted={g.pouring} />}
          {index === 6 && (
            <g pointerEvents="none">
              <rect x={-110} y={-315} width={220} height={50} rx={18} fill="#fff8de" />
              <text x={0} y={-280} textAnchor="middle" fontSize={28} fill="#285d53">
                {Math.round(g.amounts[g.active])} / 120 ml
              </text>
            </g>
          )}
        </g>
      )}
      {!g.accepted && !g.holding && !pour && index !== 4 && (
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
      {!g.accepted && (
        <text x={431} y={1660} textAnchor="middle" fontSize={29} fill="#27655b">
          {index === 4 ? "点击椰子，打开外壳" : index === 6 ? "提壶对准杯口 · 松手即停" : action}
        </text>
      )}
    </svg>
  );
}
