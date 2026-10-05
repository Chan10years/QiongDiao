"use client";

import { useState, useRef } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import type { FarmExperience, FarmStep } from "@/src/domain/agriculture/presets";
import { CircleLink } from "./circle-transition";
import { TeaBird, TeaPerch, TeaSpeechFrame } from "./tea-art";
import { CoffeeScene } from "./coffee-scene";
import { LycheeScene } from "./lychee-scene";
import { LYCHEE_PEEL_LAYOUT } from "./lychee-peel-scene";
import { LYCHEE_HARVEST_LAYOUT } from "./lychee-harvest-scene";
import { LYCHEE_JUICE_LAYOUT } from "./lychee-juice-art";
import { useOriginGesture, type OriginAction } from "./use-origin-gesture";
import "./tea-journey.css";
import "./origin-journey.css";

export interface OriginJourneyProps {
  preset: FarmExperience;
  step: FarmStep;
  index: number;
  completed: boolean;
  error: string;
  onComplete: () => Promise<void>;
  onRestart: () => void;
  onBack: () => void;
}

export function OriginJourney({
  preset,
  step,
  index,
  completed,
  error,
  onComplete,
  onRestart,
  onBack,
}: OriginJourneyProps) {
  const coffee = preset.id === "coffee";
  const action: OriginAction =
    index === 0
      ? "harvest"
      : coffee
        ? index === 1
          ? "roast"
          : "pour"
        : index === 1
          ? "peel"
          : "juice";
  const stageRef = useRef<SVGSVGElement>(null);
  const lycheeHarvest = !coffee && index === 0;
  const g = useOriginGesture(
    action,
    step.phases.length,
    completed,
    onComplete,
    stageRef,
    lycheeHarvest
      ? LYCHEE_HARVEST_LAYOUT
      : action === "peel"
        ? LYCHEE_PEEL_LAYOUT
        : action === "juice"
          ? LYCHEE_JUICE_LAYOUT
          : undefined,
  );
  const [speaking, setSpeaking] = useState(!completed);
  const displayStep = lycheeHarvest && g.phase >= 0 ? preset.steps[1] : step;
  const keyHelp =
    action === "harvest"
      ? "键盘：按两次回车或空格，摘下并放入篮中。"
      : action === "pour"
        ? "键盘：按住回车或空格注水，松开停止。"
        : action === "peel"
          ? "键盘：按回车或空格剥开果壳。"
          : "键盘：按回车或空格将原料倾倒入容器。";
  return (
    <main className="tea-world origin-world" aria-label={`${preset.name}互动体验`}>
      <div
        className="tea-page tea-page--illustrated origin-page"
        data-origin={preset.id}
        data-harvest={lycheeHarvest}
        data-processing={g.phase >= 0}
        data-completed={completed}
      >
        <header className="tea-header">
          <button onClick={onBack} aria-label="返回地图">
            <ArrowLeft />
          </button>
          <div>
            <h1>{completed ? `${preset.name}已备好` : displayStep.title}</h1>
            <span>{preset.place}</span>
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
            aria-controls="origin-speech"
            onClick={() => setSpeaking((v) => !v)}
          >
            <TeaBird />
          </button>
          {speaking && (
            <div className="tea-speech" id="origin-speech">
              <TeaSpeechFrame />
              <button aria-label="关闭讲解" onClick={() => setSpeaking(false)}>
                <X />
              </button>
              <p>
                {lycheeHarvest && g.phase < 0 ? "一穗荔枝，藏着果农的心意。" : displayStep.culture}
              </p>
            </div>
          )}
        </section>
        <p id="origin-key-help" className="tea-key-help">
          {keyHelp}
        </p>
        <svg
          ref={stageRef}
          className="tea-landscape origin-landscape"
          viewBox="0 0 862 1824"
          data-testid="origin-stage"
          data-scene={index}
          data-origin={preset.id}
          data-accepted={g.accepted}
          data-water={g.water.toFixed(3)}
          data-phase={g.phase}
          aria-label={step.title}
        >
          {coffee ? (
            <CoffeeScene index={index} completed={completed} gesture={g} />
          ) : (
            <LycheeScene index={index} completed={completed} gesture={g} />
          )}
        </svg>
        {!completed && coffee && (
          <div className="origin-caption" role="status">
            {g.phase >= 0 ? (
              <>
                <strong>{step.phases[g.phase]}</strong>
                <span>{step.note}</span>
              </>
            ) : (
              g.hint ||
              (!g.busy
                ? action === "harvest"
                  ? "摘下来，放进篮子"
                  : action === "peel"
                    ? "抓住果壳，向右剥开"
                    : action === "pour"
                      ? "提起水壶，对准滤杯"
                      : "提起料盘，对准开口"
                : "")
            )}
          </div>
        )}
        {error && (
          <div className="origin-save-error" role="alert">
            <p>{error}</p>
            <button disabled={g.retrying} onClick={() => void g.retry()}>
              {g.retrying ? "正在保存…" : "重试保存进度"}
            </button>
          </div>
        )}
        {completed && (
          <nav className="tea-finish origin-finish" aria-label="体验完成">
            <CircleLink className="tea-finish-secondary" href="/">
              <ArrowLeft />
              返回地图
            </CircleLink>
            <CircleLink className="tea-finish-primary" href={`/mix?preset=${preset.id}`}>
              去调饮
              <ArrowRight />
            </CircleLink>
            <button className="tea-finish-restart" onClick={onRestart}>
              <RotateCcw />
              重新体验
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}
