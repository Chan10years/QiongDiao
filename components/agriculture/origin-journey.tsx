"use client";

import { useState, useRef } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import type { FarmExperience, FarmStep } from "@/src/domain/agriculture/presets";
import { CircleLink } from "./circle-transition";
import { TeaBird, TeaPerch, TeaSpeechFrame } from "./tea-art";
import { CoffeeScene } from "./coffee-scene";
import { COFFEE_PICK_LAYOUT } from "./coffee-picking-scene";
import { COFFEE_POUR_LAYOUT } from "./coffee-brew-layout";
import { LycheeScene } from "./lychee-scene";
import { LYCHEE_PEEL_LAYOUT } from "./lychee-peel-scene";
import { LYCHEE_HARVEST_LAYOUT } from "./lychee-harvest-scene";
import { LYCHEE_JUICE_LAYOUT } from "./lychee-juice-art";
import { useOriginGesture, type OriginAction } from "./use-origin-gesture";
import { useCoffeeProcessing } from "./use-coffee-processing";
import { useCoffeeHarvest } from "./use-coffee-harvest";
import "./tea-journey.css";
import "./origin-journey.css";
import "./coffee-processing.css";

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
  const coffeeProcessing = coffee && index === 1 && !completed;
  const coffeePicking = coffee && index === 0 && !completed;
  const harvest = useCoffeeHarvest(coffeePicking, stageRef, onComplete);
  const coffeeHarvest = coffeePicking && harvest.phase !== "pick";
  const processing = useCoffeeProcessing(coffeeProcessing, stageRef, onComplete);
  const g = useOriginGesture(
    action,
    coffeePicking ? 0 : step.phases.length,
    completed || coffeeProcessing,
    coffeePicking ? harvest.begin : onComplete,
    stageRef,
    coffeePicking
      ? COFFEE_PICK_LAYOUT
      : lycheeHarvest
        ? LYCHEE_HARVEST_LAYOUT
        : action === "peel"
          ? LYCHEE_PEEL_LAYOUT
          : action === "juice"
            ? LYCHEE_JUICE_LAYOUT
            : action === "pour"
              ? COFFEE_POUR_LAYOUT
              : undefined,
  );
  const [speaking, setSpeaking] = useState(!completed);
  const displayStep = lycheeHarvest && g.phase >= 0 ? preset.steps[1] : step;
  const keyHelp = coffeeHarvest
    ? "键盘：挑一颗红熟果，按回车或空格拨皮、将种子入盆；其余果子自动剥开。清洗、摊晒用左右键；木辊用上下键，或反复按回车、空格。"
    : coffeeProcessing
      ? "键盘：料盘和取出熟豆按回车或空格操作；研磨机摇杆用左右方向键交替操作，或反复按回车、空格研磨。"
      : action === "harvest"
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
            <h1>
              {completed
                ? `${preset.name}已备好`
                : coffeeProcessing
                  ? processing.title
                  : coffeeHarvest
                    ? harvest.title
                    : displayStep.title}
            </h1>
            <span>{preset.place}</span>
            {coffee && (
              <ol className="coffee-chapters" aria-label="制作阶段">
                {["采收处理", "烘焙研磨", "手冲成杯"].map((title, chapter) => (
                  <li
                    key={title}
                    aria-current={index === chapter ? "step" : undefined}
                    data-done={completed || index > chapter}
                  >
                    <i aria-hidden="true">{chapter + 1}</i>
                    {title}
                  </li>
                ))}
              </ol>
            )}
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
                {coffeeHarvest
                  ? harvest.hint
                  : coffeeProcessing
                    ? processing.story
                    : lycheeHarvest && g.phase < 0
                      ? "一穗荔枝，藏着果农的心意。"
                      : displayStep.culture}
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
          data-accepted={coffeeProcessing ? processing.accepted : g.accepted}
          data-water={g.water.toFixed(3)}
          data-phase={g.phase}
          aria-label={
            coffeeProcessing ? processing.title : coffeeHarvest ? harvest.title : step.title
          }
        >
          {coffee ? (
            <CoffeeScene
              index={index}
              completed={completed}
              gesture={g}
              processing={processing}
              harvest={harvest}
            />
          ) : (
            <LycheeScene index={index} completed={completed} gesture={g} />
          )}
        </svg>
        {error && (
          <div className="origin-save-error" role="alert">
            <p>{error}</p>
            <button
              disabled={
                coffeeHarvest
                  ? harvest.retrying
                  : coffeeProcessing
                    ? processing.retrying
                    : g.retrying
              }
              onClick={() =>
                void (coffeeHarvest
                  ? harvest.retry()
                  : coffeeProcessing
                    ? processing.retry()
                    : g.retry())
              }
            >
              {(
                coffeeHarvest
                  ? harvest.retrying
                  : coffeeProcessing
                    ? processing.retrying
                    : g.retrying
              )
                ? "正在保存…"
                : "重试保存进度"}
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
