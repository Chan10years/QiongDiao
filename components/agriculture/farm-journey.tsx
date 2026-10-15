"use client";
import { getExperience, advanceExperience } from "./experience-client";
import { CircleLink, useCircleNavigation, useCircleSceneAction } from "./circle-transition";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRight, BookOpen, Check, Pause, Play, RotateCcw } from "lucide-react";
import { Scene } from "@/components/virtual/scene";
import { Glass } from "@/components/virtual/glass";
import type { FarmExperience, FarmStep } from "@/src/domain/agriculture/presets";
import { FarmToken } from "./farm-token";
import { useFarmTimeline } from "./use-farm-timeline";
import { TeaJourney } from "./tea-journey";
import { FarmStoryLayout } from "./farm-reading";
import { OriginJourney } from "./origin-journey";
import { CoffeeJourney } from "./coffee-journey";
import dynamic from "next/dynamic";
const PandanJourney = dynamic(() =>
  import("./pandan-journey").then((module) => module.PandanJourney),
);

export function FarmJourney({ preset }: { preset: FarmExperience }) {
  return preset.id === "pandan" ? (
    <PandanJourney preset={preset} />
  ) : (
    <OriginFarmJourney preset={preset} />
  );
}
function OriginFarmJourney({ preset }: { preset: FarmExperience }) {
  const navigate = useCircleNavigation();
  const transitionScene = useCircleSceneAction();
  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    getExperience()
      .then((value) => {
        if (cancelled) return;
        const saved = value.progress[preset.id] ?? 0;
        setIndex(Math.min(saved, preset.steps.length - 1));
        setCompleted(value.completed.includes(preset.id));
        setReady(true);
        sessionStorage.setItem("farm:v1:recent", preset.id);
      })
      .catch((error) => {
        if (!cancelled) setError(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, [preset.id, preset.steps.length]);
  async function advance() {
    try {
      setError("");
      await advanceExperience(preset.id, index);
      if (index + 1 === preset.steps.length) setCompleted(true);
      else setIndex(index + 1);
    } catch (error) {
      setError(error instanceof Error ? error.message : "解锁未保存，请重试。");
    }
  }
  function restart() {
    setIndex(0);
    setCompleted(false);
  }
  if (!ready)
    return (
      <Scene title={preset.name} subtitle={preset.place}>
        <p role="status">{error || "正在走进农园…"}</p>
        {error && <button onClick={() => window.location.reload()}>重新载入</button>}
      </Scene>
    );
  if (preset.id === "tea")
    return (
      <FarmStoryLayout preset={preset} index={index}>
        <TeaJourney
          // Keep the pour scene mounted when saving finishes so liquid and steam keep animating.
          key={index}
          step={preset.steps[index]}
          index={index}
          completed={completed}
          error={error}
          onComplete={advance}
          onRestart={() => transitionScene(restart)}
          onBack={() => navigate("/")}
        />
      </FarmStoryLayout>
    );
  if (preset.id === "coffee")
    return (
      <FarmStoryLayout preset={preset} index={index}>
        <CoffeeJourney
          preset={preset}
          index={index}
          completed={completed}
          error={error}
          onComplete={advance}
          onRestart={restart}
          onBack={() => navigate("/")}
        />
      </FarmStoryLayout>
    );
  if (preset.id === "lychee")
    return (
      <FarmStoryLayout preset={preset} index={index}>
        <OriginJourney
          key={`${preset.id}:${index}:${completed}`}
          preset={preset}
          step={preset.steps[index]}
          index={index}
          completed={completed}
          error={error}
          onComplete={advance}
          onRestart={() => transitionScene(restart)}
          onBack={() => navigate("/")}
        />
      </FarmStoryLayout>
    );
  return (
    <>
      {" "}
      {error && (
        <p role="alert">
          {error}
          <button onClick={() => void advance()}>重试保存进度</button>
        </p>
      )}
      <FarmStepView
        key={`${preset.id}:${index}:${completed}`}
        preset={preset}
        step={preset.steps[index]}
        index={index}
        completed={completed}
        onComplete={advance}
        onRestart={restart}
        onBack={() => navigate("/")}
      />
    </>
  );
}

function FarmStepView({
  preset,
  step,
  index,
  completed,
  onComplete,
  onRestart,
  onBack,
}: {
  preset: FarmExperience;
  step: FarmStep;
  index: number;
  completed: boolean;
  onComplete: () => void;
  onRestart: () => void;
  onBack: () => void;
}) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    queueMicrotask(update);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const timeline = useFarmTimeline((reduced ? 900 : 1500) * step.phases.length + 700, onComplete);
  const phase = Math.min(
    step.phases.length - 1,
    Math.floor(timeline.progress * step.phases.length),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState("");
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const active = timeline.running;
  const isPour = step.kind === "pour";
  function start() {
    setHint("");
    timeline.start();
  }
  function down(event: PointerEvent<HTMLButtonElement>) {
    if (active || step.gesture !== "drag") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, moved: false };
    setDragging(true);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    const x = event.clientX - drag.current.x,
      y = event.clientY - drag.current.y;
    if (Math.hypot(x, y) > 6) drag.current.moved = true;
    setOffset({ x, y });
  }
  function resetDrag() {
    drag.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
  }
  function up(event: PointerEvent<HTMLButtonElement>) {
    if (!drag.current) return;
    const rect = target.current?.getBoundingClientRect();
    const inside =
      rect &&
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    const moved = drag.current.moved;
    resetDrag();
    if (inside) start();
    else if (moved) setHint(`再试一次，拖到「${step.target}」内松开；也可以点击下方操作按钮。`);
  }
  const progress = completed ? 1 : timeline.progress;
  return (
    <Scene
      title={preset.name}
      subtitle={preset.place}
      status={completed ? "已完成" : `${index + 1} / ${preset.steps.length}`}
      className="farm-page farm-journey-page"
      onBack={onBack}
      panelTitle="农事与风味"
      visual={
        <div
          className="farm-stage"
          data-kind={step.kind}
          data-running={active}
          data-paused={timeline.paused}
          data-testid="farm-stage"
          style={{ "--farm-progress": progress, "--farm-color": preset.color } as CSSProperties}
        >
          <ol className="farm-progress" aria-label="制作进度">
            {preset.steps.map((item, i) => (
              <li
                key={item.name}
                aria-current={i === index ? "step" : undefined}
                data-done={i < index || completed}
              >
                <b>{i < index || completed ? <Check size={14} /> : i + 1}</b>
                <span>{item.name}</span>
              </li>
            ))}
          </ol>
          <div className="farm-art-zone">
            {isPour ? (
              <div className="farm-cup">
                <Glass
                  cupId="straight_300"
                  portions={[{ materialId: "demonstration", amountMl: Math.round(225 * progress) }]}
                  materials={[]}
                  color={preset.color}
                  opacity={preset.id === "tea" ? 0.55 : 0.93}
                />
                {active && <div className="farm-pour-stream" aria-hidden="true" />}
                <p className="farm-cup-caption">{preset.name} · 原料液体示意</p>
              </div>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="farm-art"
                  src={step.image}
                  alt={`${preset.crop}的${step.name}场景`}
                />
                {active && (
                  <div className="farm-process-display" aria-hidden="true">
                    <div className="farm-process-orbit">
                      <FarmToken preset={preset.id} kind={step.kind} processed={phase > 0} />
                    </div>
                    <div className="farm-process-lines">
                      <i />
                      <i />
                      <i />
                    </div>
                    <strong>{step.phases[phase]}</strong>
                  </div>
                )}
                {!active && (
                  <div className="farm-interaction">
                    <button
                      className="farm-object"
                      aria-label={
                        step.gesture === "drag" ? `拖动${preset.crop}至${step.target}` : step.action
                      }
                      onPointerDown={down}
                      onPointerMove={move}
                      onPointerUp={up}
                      onPointerCancel={resetDrag}
                      onClick={
                        step.gesture === "tap"
                          ? start
                          : (event) => {
                              if (event.detail === 0) start();
                            }
                      }
                      data-dragging={dragging}
                      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
                    >
                      <FarmToken preset={preset.id} kind={step.kind} />
                      <span>{step.gesture === "drag" ? "拖动原料" : "点击采收"}</span>
                    </button>
                    <ArrowRight className="farm-drag-arrow" aria-hidden="true" />
                    <div ref={target} className="farm-drop-target" data-ready={dragging}>
                      <span aria-hidden="true">＋</span>
                      <strong>{step.target}</strong>
                    </div>
                  </div>
                )}
              </>
            )}
            {active && (
              <div className="farm-animation-status" role="status">
                <span>{step.phases[phase]}</span>
                <span>{timeline.paused ? "已暂停" : "加工中"}</span>
                <div className="farm-meter">
                  <i style={{ transform: `scaleX(${progress})` }} />
                </div>
              </div>
            )}
          </div>
        </div>
      }
    >
      <article className="farm-culture" key={step.name}>
        <p className="farm-eyebrow">
          <BookOpen size={16} />
          {completed ? "从土地到杯中" : `${preset.crop} · ${step.name}的故事`}
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {completed ? "原料已解锁，可以自由调饮" : step.title}
        </h2>
        <p className="farm-story">{completed ? preset.story : step.culture}</p>
        <p className="farm-note">
          {completed
            ? `本次获得：${preset.name}。未加糖奶或其他饮料，可在自由调饮中选用。`
            : step.note}
        </p>
        {hint && (
          <p role="status" className="farm-small">
            {hint}
          </p>
        )}
        {completed ? (
          <div className="farm-actions">
            <CircleLink className="farm-primary" href={`/mix?preset=${preset.id}`}>
              使用已解锁原料 <ArrowRight size={18} />
            </CircleLink>
            <CircleLink className="farm-secondary" href="/">
              返回地图
            </CircleLink>
            <button className="farm-text-link" onClick={onRestart}>
              <RotateCcw size={16} />
              重新体验
            </button>
          </div>
        ) : (
          <div className="farm-actions">
            {active ? (
              <button className="farm-primary" onClick={timeline.togglePause}>
                {timeline.paused ? <Play size={17} /> : <Pause size={17} />}{" "}
                {timeline.paused ? "继续演示" : "暂停，读一读故事"}
              </button>
            ) : (
              <button className="farm-primary" onClick={start}>
                {step.action}
                <ArrowRight size={18} />
              </button>
            )}
            <p className="farm-small">
              {active
                ? "演示结束后自动进入下一步"
                : step.gesture === "drag"
                  ? `拖动原料，或点击按钮完成同一个动作`
                  : "一次操作，后续工序自动演示"}
            </p>
          </div>
        )}
        {(index > 0 || completed) && (
          <details className="farm-sources farm-story-recap">
            <summary>回看已走过的农事故事</summary>
            {preset.steps.slice(0, completed ? preset.steps.length : index).map((previous, i) => (
              <section key={previous.name}>
                <h3>
                  {i + 1}. {previous.name} · {previous.title}
                </h3>
                <p>{previous.culture}</p>
                <p className="farm-note">{previous.note}</p>
              </section>
            ))}
          </details>
        )}
        <details className="farm-sources">
          <summary>了解这段文化的来源</summary>
          {preset.sources.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
              {source.title} ↗
            </a>
          ))}
        </details>
      </article>
    </Scene>
  );
}
