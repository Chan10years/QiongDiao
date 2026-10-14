import { useId, type ReactNode, type CSSProperties } from "react";
import { OriginSprite } from "./origin-art";
import { CoffeeSeed } from "./coffee-materials";
import { CoffeeSeedBasin, CoffeePeelBasket } from "./coffee-containers";
import type { CoffeeHarvest } from "./use-coffee-harvest";
import { COFFEE_PEEL_WORK } from "./use-coffee-peeling";

const SELECTABLE_FRUIT = { x: 360, y: 1310 };

function Fruit({
  size = 44,
  angle = 0,
  green = false,
  shadow = false,
  hint = false,
}: {
  size?: number;
  angle?: number;
  green?: boolean;
  shadow?: boolean;
  hint?: boolean;
}) {
  return (
    <g>
      {shadow && (
        <g pointerEvents="none">
          <ellipse
            cx={-3}
            cy={size * 0.53}
            rx={size * 0.32}
            ry={2.2}
            fill="#654c29"
            opacity={0.14}
          />
          <ellipse
            cx={-4}
            cy={size * 0.55}
            rx={size * 0.4}
            ry={3.4}
            fill="#654c29"
            opacity={0.06}
          />
        </g>
      )}
      <g
        className={hint ? "coffee-table-fruit-sway" : undefined}
        transform={`rotate(${angle})`}
        style={green ? { filter: "hue-rotate(85deg) saturate(.55)" } : undefined}
      >
        <OriginSprite
          name="coffee-cherry"
          x={-size / 2}
          y={-size * 0.55}
          width={size}
          height={size * 1.1}
        />
      </g>
    </g>
  );
}

function SplitFruit({ amount, core = true }: { amount: number; core?: boolean }) {
  const id = useId();
  const spread = amount * 0.26;
  return (
    <g pointerEvents="none">
      <defs>
        <clipPath id={`${id}-left`}>
          <rect x={-45} y={-50} width={45} height={100} />
        </clipPath>
        <clipPath id={`${id}-right`}>
          <rect y={-50} width={45} height={100} />
        </clipPath>
      </defs>
      {core && amount > 5 && (
        <g opacity={Math.min(1, amount / 45)}>
          <ellipse cy={4} rx={22} ry={27} fill="#e4c58e" stroke="#b4955e" strokeWidth={1.4} />
          <g transform="scale(1.25)">
            <CoffeeSeed x={-8} y={-4} angle={-52} husk />
            <CoffeeSeed x={9} y={10} angle={48} husk />
          </g>
        </g>
      )}
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${side * spread} ${amount * 0.075}) rotate(${side * amount * 0.18})`}
        >
          <g clipPath={`url(#${id}-${side < 0 ? "left" : "right"})`}>
            <Fruit size={72} />
          </g>
          {amount > 12 && (
            <path
              d={side < 0 ? "M-2-29Q-10-4-2 32L2 30Q-5-4 2-29Z" : "M2-29Q10-4 2 32L-2 30Q5-4-2-29Z"}
              fill="#efcba1"
              stroke="#a45c45"
              strokeWidth={1.2}
              opacity={Math.min(1, amount / 50)}
            />
          )}
        </g>
      ))}
    </g>
  );
}

function FallenPeel({ side }: { side: number }) {
  return (
    <g transform={`scale(${side} 1)`} pointerEvents="none">
      <ellipse cy={9} rx={24} ry={3} fill="#604022" opacity={0.12} />
      <path
        d="M-27-5Q-20-20 3-13Q21-10 28 8Q0 21-27-5Z"
        fill="#b43d3f"
        stroke="#823337"
        strokeWidth={1.8}
      />
      <path
        d="M-24-6Q-11-11 5-5Q20 1 25 8Q-1 13-24-6Z"
        fill="#e9bc8e"
        stroke="#b57658"
        strokeWidth={1.2}
      />
      <path d="M-19-5Q2-3 20 7" fill="none" stroke="#f5d4a5" strokeWidth={2} />
      <path d="M-23 1Q-9 15 13 12" fill="none" stroke="#d65750" strokeWidth={2} />
    </g>
  );
}

export function CoffeeFruitPrepScene({
  harvest: h,
  children,
  tool,
}: {
  harvest: CoffeeHarvest;
  children: ReactNode;
  tool?: ReactNode;
}) {
  const p = h.peeling;
  const sorting = h.phase === "sort";
  const preparing = ["sort", "focus", "peel"].includes(h.phase);
  const peeling = h.phase === "peel";
  const taking = Math.max(0, Math.min(1, (p.position.x - 310) / 120));
  const depositing = Math.max(0, Math.min(1, (p.position.x - 430) / 220));
  const displayStep = p.displayStep;
  const basinTransform = preparing
    ? "translate(650px,1300px) scale(1.1)"
    : h.phase === "ready"
      ? "translate(220px,1310px) scale(1)"
      : "translate(430px,1300px) scale(2)";
  return (
    <g className="coffee-prep-arrive">
      <g
        className="coffee-prep-container"
        style={{
          transform: preparing
            ? "translate(250px,1480px) scale(.85)"
            : "translate(-250px,1480px) scale(.85)",
        }}
        data-layer="coffee-peels-basket"
        data-peels={p.opened.length * 2}
        pointerEvents="none"
      >
        <CoffeePeelBasket>
          {p.opened.flatMap((i) =>
            [-1, 1].map((side) => (
              <g
                key={`${i}:${side}`}
                className="coffee-peel-discard"
                style={
                  {
                    "--peel-from-x": `${(430 + side * 34 - 250) / 0.85}px`,
                    "--peel-from-y": `${(1208 - 1480) / 0.85}px`,
                    "--peel-to-x": `${-85 + i * 43 + (side > 0 ? 23 : 0)}px`,
                    "--peel-to-y": `${-24 + (i % 2) * 12 + (side > 0 ? 8 : 0)}px`,
                    animationDelay: `${side > 0 ? 90 : 0}ms`,
                  } as CSSProperties
                }
              >
                <FallenPeel side={side} />
              </g>
            )),
          )}
        </CoffeePeelBasket>
      </g>
      <g
        className="coffee-prep-container"
        data-layer="coffee-loose-fruits"
        style={{ transform: preparing ? "translate(310px,1260px)" : "translate(-250px,1260px)" }}
        pointerEvents="none"
      >
        {[
          [0, 0],
          [-30, 6],
          [25, 13],
          [-15, 27],
          [17, 35],
        ]
          .slice(p.automatic || displayStep === "done" ? p.deposited.length + 2 : 0)
          .map(([x, y], i) => (
            <g key={`${x}:${y}`} transform={`translate(${x} ${y})`}>
              <Fruit size={42} angle={i * 31 - 40} shadow />
            </g>
          ))}
        <g transform="translate(70 112)">
          <Fruit size={43} angle={18} green shadow />
        </g>
      </g>
      {sorting && (
        <g
          role="button"
          tabIndex={h.arriving ? -1 : 0}
          aria-label="红熟果1"
          aria-describedby="origin-key-help"
          className="origin-object coffee-select-fruit"
          pointerEvents={h.arriving ? "none" : "auto"}
          transform={`translate(${SELECTABLE_FRUIT.x} ${SELECTABLE_FRUIT.y})`}
          onClick={() => h.select(0)}
          onKeyDown={(e) => {
            if (["Enter", " "].includes(e.key) && !e.repeat) {
              e.preventDefault();
              h.select(0);
            }
          }}
        >
          <Fruit size={58} angle={-12} shadow hint={!h.arriving} />
          <g>
            <ellipse rx={53} ry={55} fill="transparent" stroke="none" />
          </g>
        </g>
      )}
      {h.phase === "focus" && (
        <g
          transform={`translate(${COFFEE_PEEL_WORK.x} ${COFFEE_PEEL_WORK.y})`}
          pointerEvents="none"
        >
          <g
            className="coffee-selected-fruit"
            style={
              {
                "--selected-from-x": `${SELECTABLE_FRUIT.x - COFFEE_PEEL_WORK.x}px`,
                "--selected-from-y": `${SELECTABLE_FRUIT.y - COFFEE_PEEL_WORK.y}px`,
              } as CSSProperties
            }
          >
            <Fruit size={72} />
          </g>
        </g>
      )}
      <g
        className="coffee-prep-container"
        data-layer="coffee-receiving-tray"
        style={{ transform: basinTransform }}
      >
        <CoffeeSeedBasin water={h.phase === "wash" ? h.progress : undefined} tool={tool}>
          {peeling
            ? p.deposited.map((pair) => (
                <g
                  key={pair}
                  transform={`translate(${p.placed[pair]?.x ?? 0} ${p.placed[pair]?.y ?? -18})`}
                >
                  {[-1, 1].map((side) => (
                    <g key={side}>
                      <ellipse
                        className="coffee-seed-contact"
                        cx={side < 0 ? -11 : 8}
                        cy={side < 0 ? 4 : 10}
                        rx={11}
                        ry={2.1}
                        fill="#574a30"
                        style={{ animationDelay: `${side > 0 ? 45 : 0}ms` }}
                      />
                      <g
                        className="coffee-seed-landing"
                        data-seed-landing={pair}
                        style={
                          {
                            "--seed-from-x": `${(p.releases[pair]?.x ?? 0) - (p.placed[pair]?.x ?? 0)}px`,
                            "--seed-from-y": `${(p.releases[pair]?.y ?? -32) - (p.placed[pair]?.y ?? -18)}px`,
                            "--seed-turn": `${side * 5}deg`,
                            animationDelay: `${side > 0 ? 45 : 0}ms`,
                          } as CSSProperties
                        }
                      >
                        <CoffeeSeed
                          x={side < 0 ? -9 : 10}
                          y={side < 0 ? -1 : 5}
                          angle={side < 0 ? -40 : 39}
                          husk
                          shadow={false}
                        />
                      </g>
                    </g>
                  ))}
                </g>
              ))
            : children}
        </CoffeeSeedBasin>
      </g>
      {peeling && displayStep !== "landing" && displayStep !== "done" && (
        <g
          role={p.automatic ? undefined : "button"}
          tabIndex={p.automatic ? undefined : 0}
          aria-label={p.automatic ? undefined : p.label}
          aria-describedby="origin-key-help"
          className={`coffee-peel-object ${p.automatic ? "is-automatic" : "origin-object"} ${p.holding ? "is-held" : ""}`}
          data-peel-step={displayStep}
          pointerEvents={p.automatic ? "none" : "auto"}
          transform={`translate(${p.position.x} ${p.position.y})`}
          {...p.handlers}
        >
          {!p.holding && !p.automatic && displayStep !== "deposit" && (
            <ellipse cy={37} rx={19} ry={3} fill="#654c29" opacity={0.13} pointerEvents="none" />
          )}
          {displayStep === "open" ? (
            <SplitFruit amount={p.offset} />
          ) : displayStep === "deposit" ? (
            <g transform={`scale(${1.65 - depositing * 0.55})`}>
              <CoffeeSeed x={-9} y={-1} angle={-40} husk />
              <CoffeeSeed x={10} y={5} angle={39} husk />
            </g>
          ) : (
            <Fruit size={42 + taking * 30} angle={-18 * (1 - taking)} />
          )}
          <ellipse rx={57} ry={51} fill="transparent" />
        </g>
      )}
      <g
        className="coffee-prep-container"
        style={{ transform: basinTransform }}
        pointerEvents="none"
      >
        <CoffeeSeedBasin frontOnly />
      </g>
    </g>
  );
}
