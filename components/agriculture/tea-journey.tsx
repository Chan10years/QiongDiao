"use client";

import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import type { FarmStep } from "@/src/domain/agriculture/presets";
import { CircleLink } from "./circle-transition";
import {
  TeaBird,
  TeaPerch,
  TeaSpeechFrame,
  TeaHarvestShrub,
  TeaHarvestLeaf,
  TeaHarvestBasket,
  TeaHarvestForeground,
  TEA_BASKET_OFFSET_X,
  TeaKettle,
  TeaCup,
} from "./tea-art";
import { TeaPackingScene } from "./tea-packing-scene";
import {
  TeaTableSetting,
  TeaTableForeground,
  TeaBoundBundle,
  TEA_POUR_TRANSFORM,
  TEA_POUR_OFFSET_X,
  TEA_PACK_TRANSITION_MS,
  TEA_KETTLE_REST,
  TEA_KETTLE_SCALE,
  TEA_KETTLE_SPOUT,
  TEA_STREAM_THROW,
  TEA_BUNDLE_BOTTOM_Y,
} from "./tea-table-setting";
import { TeaLiquid, TeaWaterStream, TeaSteam } from "./tea-pour-effects";
import { FarmDragGuide } from "./farm-drag-guide";
import { markFarmBirdHintSeen } from "./farm-tap-hint";
import "./tea-journey.css";

type Point = { x: number; y: number };
type Leaf = Point & { detached: boolean; collected: boolean };
// Petiole (-90, 33) sits inside the opaque branch at (200, 1113).
const starts: Point[] = [{ x: 290, y: 1080 }];
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function TeaJourney({
  step,
  index,
  completed,
  error,
  onComplete,
  onRestart,
  onBack,
}: {
  step: FarmStep;
  index: number;
  completed: boolean;
  error: string;
  onComplete: () => Promise<void>;
  onRestart: () => void;
  onBack: () => void;
}) {
  const [speaking, setSpeaking] = useState(!completed);
  const [leaves, setLeaves] = useState<Leaf[]>(() =>
    starts.map((p) => ({ ...p, detached: false, collected: false })),
  );
  const [packed, setPacked] = useState(false);
  const [water, setWater] = useState(completed ? 1 : 0);
  const [kettle, setKettle] = useState<Point>(TEA_KETTLE_REST);
  const [pouring, setPouring] = useState(false);
  const [transition, setTransition] = useState(0);
  const [holding, setHolding] = useState(false);
  const [activeLeaf, setActiveLeaf] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; start: Point; origin: Point } | null>(null);
  const done = useRef(false);
  const callback = useRef(onComplete);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  const finished =
    index === 0 ? leaves.every((l) => l.collected) : index === 1 ? packed : water >= 1;

  // Each scene submits once, after its physical interaction and short process transition.
  useEffect(() => {
    if (!finished || completed || done.current) return;
    done.current = true;
    const begin = window.setTimeout(() => {
      setTransition(1);
      setPouring(false);
      setHolding(false);
      setKettle(TEA_KETTLE_REST);
      if (index === 2) setSpeaking(false);
    }, 0);
    const end = window.setTimeout(
      () => {
        setTransition(3);
        void callback.current();
      },
      index === 2
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 150
          : 700
        : index === 1
          ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 450
            : TEA_PACK_TRANSITION_MS
          : 900,
    );
    return () => {
      clearTimeout(begin);
      clearTimeout(end);
    };
  }, [index, finished, completed]);

  useEffect(() => {
    if (!pouring || transition || completed) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      // Cap long background-tab frames; hidden time must not fill the cup.
      const delta = Math.min(now - previous, 70);
      previous = now;
      setWater((value) => Math.min(1, value + delta / 3000));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pouring, transition, completed]);

  function point(event: PointerEvent<SVGGElement>): Point {
    const matrix = svg.current!.getScreenCTM()!;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    // Pouring retains its local geometry inside the shared full-height artboard.
    return index === 2
      ? { x: (p.x - TEA_POUR_OFFSET_X) / 2.1, y: (p.y - 650) / 2.1 }
      : { x: p.x, y: p.y };
  }
  function down(event: PointerEvent<SVGGElement>, id: number) {
    if (transition || completed || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const start = point(event);
    drag.current = {
      id,
      start,
      origin: index === 0 ? (leaves[id].detached ? leaves[id] : starts[id]) : kettle,
    };
    setHolding(true);
    setActiveLeaf(index === 0 ? id : null);
  }
  function move(event: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d || transition) return;
    const p = point(event),
      dx = p.x - d.start.x,
      dy = p.y - d.start.y;
    if (index === 0)
      setLeaves((old) =>
        old.map((l, i) =>
          i === d.id
            ? {
                ...l,
                x:
                  l.detached || Math.hypot(dx, dy) > 38
                    ? clamp(d.origin.x + dx, 80, 790)
                    : starts[i].x,
                y:
                  l.detached || Math.hypot(dx, dy) > 38
                    ? clamp(d.origin.y + dy, 470, 1550)
                    : starts[i].y,
                detached: l.detached || Math.hypot(dx, dy) > 38,
              }
            : l,
        ),
      );
    if (index === 2) {
      const next = { x: clamp(d.origin.x + dx, 95, 340), y: clamp(d.origin.y + dy, 95, 310) };
      setKettle(next);
      // Apply the art scale to the spout so the larger kettle keeps its pour target aligned.
      setPouring(
        Math.abs(next.x + TEA_KETTLE_SPOUT.x * TEA_KETTLE_SCALE - TEA_STREAM_THROW - 181) < 28 &&
          next.y + TEA_KETTLE_SPOUT.y * TEA_KETTLE_SCALE > 105 &&
          next.y + TEA_KETTLE_SPOUT.y * TEA_KETTLE_SCALE < 193,
      );
    }
  }
  function release(cancelled = false) {
    const d = drag.current;
    drag.current = null;
    setHolding(false);
    setPouring(false);
    if (!d) return;
    if (index === 0)
      setLeaves((old) =>
        old.map((l, i) => {
          if (i !== d.id) return l;
          if (!l.detached) return { ...l, ...starts[i] };
          // Drop bounds follow the basket opening on the reference artboard.
          if (
            !cancelled &&
            ((l.x - (663 + TEA_BASKET_OFFSET_X)) / 235) ** 2 + ((l.y - 1325) / 115) ** 2 < 1
          )
            return { ...l, collected: true };
          return l;
        }),
      );
    if (index === 2) setKettle(TEA_KETTLE_REST);
  }
  function key(event: KeyboardEvent<SVGGElement>, id = 0) {
    if (transition || completed) return;
    if (!["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    if (index === 0 && (event.key === "Enter" || event.key === " ")) {
      setLeaves((old) =>
        old.map((l, i) =>
          i === id
            ? l.detached
              ? { ...l, collected: true }
              : { ...l, detached: true, x: 560, y: 1150 }
            : l,
        ),
      );
    } else if (index === 2 && !event.repeat && (event.key === "Enter" || event.key === " ")) {
      setKettle({
        x: 181 + TEA_STREAM_THROW - TEA_KETTLE_SPOUT.x * TEA_KETTLE_SCALE,
        y: 155 - TEA_KETTLE_SPOUT.y * TEA_KETTLE_SCALE,
      });
      setPouring(true);
      setHolding(true);
    }
  }
  const handlers = (id = 0) => ({
    onPointerDown: (e: PointerEvent<SVGGElement>) => down(e, id),
    onPointerMove: move,
    onPointerUp: () => release(),
    onPointerCancel: () => release(true),
    onLostPointerCapture: () => {
      if (drag.current) release(true);
    },
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => key(e, id),
  });
  return (
    <main className="tea-world" aria-label="鹧鸪茶汤互动体验">
      <div
        data-completed={completed}
        className={
          index === 0
            ? "tea-page tea-page--illustrated tea-page--harvest"
            : index === 1
              ? "tea-page tea-page--illustrated tea-page--packing"
              : "tea-page tea-page--illustrated tea-page--pouring"
        }
      >
        <header className="tea-header">
          <button onClick={onBack} aria-label="返回地图">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="m13 5-7 7 7 7M6 12h14"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div>
            <h1>{completed ? "鹧鸪茶汤已备好" : step.title}</h1>
            <span>万宁 · 东山岭</span>
          </div>
        </header>

        <section className="tea-story-space" aria-label="农事与文化">
          <div className="tea-perch" aria-hidden="true">
            <TeaPerch />
          </div>
          <button
            className="tea-bird"
            aria-label="小鸟讲解"
            aria-expanded={speaking}
            aria-controls="tea-speech"
            onClick={() => {
              markFarmBirdHintSeen();
              setSpeaking((v) => !v);
            }}
          >
            <TeaBird />
          </button>
          {speaking && (
            <div className="tea-speech" id="tea-speech">
              <TeaSpeechFrame />
              <p>{step.culture}</p>
            </div>
          )}
        </section>
        <p className="tea-key-help" id="tea-key-help">
          键盘：叶片按两次回车摘下并入篮；茶包按回车或空格绑扎；按住空格或回车注水，松开停止。
        </p>
        <svg
          ref={svg}
          className="tea-landscape"
          viewBox="0 0 862 1824"
          aria-label={step.title}
          data-testid="tea-stage"
          data-scene={index}
          data-water={water.toFixed(3)}
          data-packed={packed}
          data-interacting={holding || Boolean(transition) || completed}
          data-collected={leaves.filter((l) => l.collected).length}
        >
          <defs>
            <filter
              id="tea-leaf-edge"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
              colorInterpolationFilters="sRGB"
            >
              <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="expanded" />
              <feFlood floodColor="#fff4a5" result="glow" />
              <feComposite in="glow" in2="expanded" operator="in" result="edge" />
              <feMerge>
                <feMergeNode in="edge" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="tea-cup-clip">
              <path d="M125 218Q181 196 237 218L224 321Q181 338 137 321Z" />
            </clipPath>
          </defs>

          {index === 0 && (
            <>
              <g className={transition ? "tea-harvest-tree is-leaving" : "tea-harvest-tree"}>
                <g className={holding && !leaves[0].detached ? "tea-branch tugged" : "tea-branch"}>
                  <TeaHarvestShrub />
                </g>
              </g>
              <g className={transition ? "tea-harvest-basket is-leaving" : "tea-harvest-basket"}>
                <TeaHarvestBasket />
                <g transform={`translate(${655 + TEA_BASKET_OFFSET_X} 1370)`}>
                  {leaves.map(
                    (l, i) =>
                      l.collected && (
                        <g key={i} transform="rotate(-25) scale(.8)">
                          <TeaHarvestLeaf />
                        </g>
                      ),
                  )}
                </g>
                <TeaHarvestBasket front />
              </g>
              <TeaHarvestForeground />
              {/* Last scene layer keeps the highlighted leaf above all decorative artwork. */}
              {leaves.map(
                (leaf, i) =>
                  !leaf.collected && (
                    <g
                      key={i}
                      className={
                        !leaf.detached ? (holding ? "tea-branch tugged" : "tea-branch") : undefined
                      }
                    >
                      <g
                        role="button"
                        tabIndex={transition ? -1 : 0}
                        aria-label={`茶叶${i + 1}${leaf.detached ? "，已摘下" : "，在枝上"}`}
                        aria-describedby="tea-key-help"
                        className="tea-pickable"
                        data-detached={leaf.detached}
                        data-layer="pick-leaf"
                        transform={`translate(${leaf.detached ? leaf.x : starts[i].x} ${leaf.detached ? leaf.y : starts[i].y})`}
                        {...handlers(i)}
                      >
                        <g
                          transform={
                            leaf.detached
                              ? "rotate(-15)"
                              : holding && activeLeaf === i
                                ? "translate(-90 33) scale(.92 1.06) translate(90 -33)"
                                : undefined
                          }
                        >
                          <TeaHarvestLeaf />
                        </g>
                      </g>
                    </g>
                  ),
              )}
            </>
          )}
          {index === 0 && (
            <FarmDragGuide
              from={leaves[activeLeaf ?? 0]}
              to={{ x: 663 + TEA_BASKET_OFFSET_X, y: 1325 }}
              visible={holding && !transition && !completed}
            />
          )}
          {index === 1 && <TeaPackingScene packed={packed} onPack={() => setPacked(true)} />}
          {index === 2 && (
            <>
              <TeaTableSetting />
              <g transform={TEA_POUR_TRANSFORM} data-layer="tea-pour-objects">
                <ellipse
                  cx={TEA_KETTLE_REST.x}
                  cy="296"
                  rx={holding ? 38 : 68}
                  ry="10"
                  fill="#876c43"
                  opacity={holding ? 0.12 : 0.22}
                />
                <g
                  role="button"
                  aria-label="提壶注水"
                  aria-describedby="tea-key-help"
                  tabIndex={completed || transition ? -1 : 0}
                  className={transition || completed ? "tea-kettle is-settling" : "tea-kettle"}
                  data-layer="kettle-back"
                  style={{ transform: `translate(${kettle.x}px, ${kettle.y}px)` }}
                  {...handlers()}
                  onKeyUp={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      setPouring(false);
                      setHolding(false);
                      setKettle(TEA_KETTLE_REST);
                    }
                  }}
                  onBlur={() => {
                    setPouring(false);
                    setHolding(false);
                    setKettle(TEA_KETTLE_REST);
                  }}
                >
                  <g transform={`scale(${TEA_KETTLE_SCALE})`}>
                    <g
                      className="tea-kettle-tilt"
                      style={{
                        transform: `translate(${TEA_KETTLE_SPOUT.x}px, ${TEA_KETTLE_SPOUT.y}px) rotate(${pouring ? -18 : 0}deg) translate(${-TEA_KETTLE_SPOUT.x}px, ${-TEA_KETTLE_SPOUT.y}px)`,
                      }}
                    >
                      <TeaKettle />
                    </g>
                  </g>{" "}
                </g>
                <TeaCup />
                <g clipPath="url(#tea-cup-clip)">
                  <g
                    data-layer="cup-tea"
                    transform={`translate(178 ${TEA_BUNDLE_BOTTOM_Y}) scale(.53)`}
                  >
                    <TeaBoundBundle />
                  </g>
                </g>
                <g clipPath="url(#tea-cup-clip)">
                  <TeaLiquid water={water} steeping={transition > 0 || completed} />
                </g>
                {pouring && water < 1 && (
                  <TeaWaterStream
                    water={water}
                    spout={{
                      x: kettle.x + TEA_KETTLE_SPOUT.x * TEA_KETTLE_SCALE,
                      y: kettle.y + TEA_KETTLE_SPOUT.y * TEA_KETTLE_SCALE,
                    }}
                  />
                )}
                {(transition > 0 || completed) && <TeaSteam />}
                <TeaCup front />
              </g>
              <TeaTableForeground />
              <FarmDragGuide
                from={{
                  x: (kettle.x + TEA_KETTLE_SPOUT.x * TEA_KETTLE_SCALE) * 2.1 + TEA_POUR_OFFSET_X,
                  y: (kettle.y + TEA_KETTLE_SPOUT.y * TEA_KETTLE_SCALE) * 2.1 + 650,
                }}
                to={{ x: 181 * 2.1 + TEA_POUR_OFFSET_X, y: 218 * 2.1 + 650 }}
                visible={holding && !pouring && !transition && !completed}
              />
            </>
          )}
        </svg>
        {error && (
          <div className="tea-save-error" role="alert">
            {error}
            <button onClick={() => void onComplete()}>重试保存进度</button>
          </div>
        )}
        {completed && (
          <nav className="tea-finish" aria-label="体验完成">
            <CircleLink className="tea-finish-secondary" href="/">
              <ArrowLeft aria-hidden="true" />
              返回地图
            </CircleLink>
            <CircleLink className="tea-finish-primary" href="/mix?preset=tea">
              去调饮
              <ArrowRight aria-hidden="true" />
            </CircleLink>
            <button className="tea-finish-restart" onClick={onRestart}>
              <RotateCcw aria-hidden="true" />
              重新体验
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}
