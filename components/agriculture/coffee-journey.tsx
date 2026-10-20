"use client";

import { useRef, useState, type RefObject } from "react";
import { preload } from "react-dom";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import type { FarmExperience } from "@/src/domain/agriculture/presets";
import { CircleLink } from "./circle-transition";
import { TeaBird, TeaPerch, TeaSpeechFrame } from "./tea-art";
import { markFarmBirdHintSeen } from "./farm-tap-hint";
import { CoffeeSprite } from "./coffee-art";
import { COFFEE_PRELOAD } from "./coffee-assets";
import { CoffeeHarvest } from "./coffee-harvest";
import { CoffeeRoast } from "./coffee-roast";
import { CoffeePour } from "./coffee-pour";
import { COFFEE_LAYOUT, coffeeSpout, type CoffeeSceneIndex } from "./coffee-layout";
import { FarmDragGuide } from "./farm-drag-guide";
import { useCoffeeGesture } from "./use-coffee-gesture";
import "./tea-journey.css";
import "./coffee-journey.css";
import "./farm-finish.css";

interface Props {
  preset: FarmExperience;
  index: number;
  completed: boolean;
  error: string;
  onComplete: () => Promise<void>;
  onRestart: () => void;
  onBack: () => void;
}

export function CoffeeJourney({
  preset,
  index,
  completed,
  error,
  onComplete,
  onRestart,
  onBack,
}: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [closedFor, setClosedFor] = useState<number | null>(completed ? index : null);
  const speaking = closedFor !== index;
  const scene = index as CoffeeSceneIndex;
  const step = preset.steps[index];
  for (const href of COFFEE_PRELOAD) preload(href, { as: "image" });
  const keyHelp =
    index === 0
      ? "键盘：按两次回车或空格，摘下并放入篮中。"
      : index === 1
        ? "点击豆堆中高亮的咖啡豆，或拖入机器；键盘按回车或空格开始处理。"
        : "键盘：按住回车或空格注水，松开停止。";
  return (
    <main className="tea-world coffee-world" aria-label="兴隆咖啡液互动体验">
      <div
        className="tea-page tea-page--illustrated coffee-page"
        data-scene={index}
        data-completed={completed}
      >
        <svg
          ref={svg}
          className="coffee-stage"
          viewBox="0 0 862 1824"
          data-testid="origin-stage"
          data-origin="coffee"
          data-scene={index}
          aria-label={step.title}
        >
          <CoffeeSprite name="backdrop" width={862} height={1824} data-layer="coffee-backdrop" />
          {/* The setting is outside the keyed act: saving a step cannot replay its entry. */}
          <g className="coffee-worktable" data-layer="coffee-worktable">
            <g
              className={index === 1 ? "coffee-shrubs-entry" : undefined}
              data-layer="coffee-shrubs"
              pointerEvents="none"
            >
              <image
                href="/art/agriculture/tea/packing-shrubs.png"
                y={-190}
                width={862}
                height={1800}
                preserveAspectRatio="none"
                data-layer="packing-shrubs"
              />
            </g>
            <g
              className={index === 1 ? "coffee-table-entry tea-pack-table" : undefined}
              data-layer="packing-table"
              pointerEvents="none"
            >
              <image
                href="/art/agriculture/tea/worktable-reference.png"
                width={862}
                height={1824}
                preserveAspectRatio="none"
              />
            </g>
          </g>
          <CoffeeAct
            key={index}
            index={scene}
            completed={completed}
            onComplete={onComplete}
            svg={svg}
            error={error}
          />
        </svg>
        <header className="tea-header coffee-header">
          <button onClick={onBack} aria-label="返回地图">
            <ArrowLeft />
          </button>
          <div>
            <h1>{completed ? "兴隆咖啡液已备好" : step.title}</h1>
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
            aria-controls="coffee-speech"
            onClick={() => {
              markFarmBirdHintSeen();
              setClosedFor(speaking ? index : null);
            }}
          >
            <TeaBird />
          </button>
          {speaking && (
            <div className="tea-speech" id="coffee-speech">
              <TeaSpeechFrame />
              <p>{step.culture}</p>
            </div>
          )}
        </section>
        <p id="coffee-key-help" className="coffee-key-help">
          {keyHelp}
        </p>
        {completed && (
          <nav className="tea-finish farm-finish coffee-finish" aria-label="体验完成">
            <CircleLink className="tea-finish-secondary" href="/">
              <ArrowLeft />
              返回地图
            </CircleLink>
            <CircleLink className="tea-finish-primary" href="/mix?preset=coffee">
              去调饮
              <ArrowRight />
            </CircleLink>
            <button
              className="tea-finish-restart"
              onClick={() => {
                setClosedFor(null);
                onRestart();
              }}
            >
              <RotateCcw />
              重新体验
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}

function CoffeeAct({
  index,
  completed,
  onComplete,
  svg,
  error,
}: {
  index: CoffeeSceneIndex;
  completed: boolean;
  onComplete: () => Promise<void>;
  svg: RefObject<SVGSVGElement | null>;
  error: string;
}) {
  const g = useCoffeeGesture(index, completed, onComplete, svg);
  return (
    <g
      className="coffee-act"
      data-testid="coffee-act"
      data-accepted={g.accepted}
      data-interacting={g.holding || g.busy}
      data-water={g.water.toFixed(3)}
      data-phase={g.phase}
    >
      {index === 0 ? (
        <CoffeeHarvest gesture={g} />
      ) : index === 1 ? (
        <CoffeeRoast gesture={g} />
      ) : (
        <CoffeePour gesture={g} completed={completed} />
      )}
      <FarmDragGuide
        from={index === 2 ? coffeeSpout(g.position) : g.position}
        to={
          index === 0
            ? COFFEE_LAYOUT.harvest.target
            : index === 1
              ? COFFEE_LAYOUT.roast.target
              : COFFEE_LAYOUT.filter
        }
        visible={g.holding && !g.busy && !g.pouring}
      />
      <text className="coffee-sr-status" role="status" aria-live="polite">
        {g.hint}
      </text>
      {error && (
        <foreignObject x={95} y={1510} width={672} height={220}>
          <div className="coffee-save-error" role="alert">
            <p>{error}</p>
            <button disabled={g.retrying} onClick={() => void g.retry()}>
              {g.retrying ? "正在保存…" : "重试保存进度"}
            </button>
          </div>
        </foreignObject>
      )}
    </g>
  );
}
