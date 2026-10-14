"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, X, Pause, Play } from "lucide-react";
import {
  emptyPandanProgress,
  pandanBasesReady,
  pandanFlow,
  type PandanPart,
  type PandanProgress,
} from "@/src/domain/agriculture/pandan-flow";
import { advancePandan, getExperience } from "./experience-client";
import { CircleLink, useCircleNavigation, useCircleSceneAction } from "./circle-transition";
import { TeaBird, TeaPerch, TeaSpeechFrame } from "./tea-art";
import { PandanFilmChoice, PandanFilmFinished, PandanFilmScene } from "./pandan-film-scene";
import { usePandanFilm } from "./use-pandan-film";
import { pandanStory, pandanChapterIndex } from "./pandan-story";
import "./tea-journey.css";
import "./origin-journey.css";
import "./pandan-journey.css";
import "./pandan-film.css";

const partNames = { pandan: "斑斓原汁", coconut: "新鲜椰奶", blend: "合成一杯" };
export function PandanJourney() {
  const navigate = useCircleNavigation();
  const changeScene = useCircleSceneAction();
  const [progress, setProgress] = useState<PandanProgress>(emptyPandanProgress);
  const [part, setPart] = useState<PandanPart | null>(null);
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  const [speaking, setSpeaking] = useState(true);
  const [replay, setReplay] = useState(0);
  const navigation = useRef(0);
  useEffect(() => {
    let alive = true;
    getExperience()
      .then((value) => {
        if (!alive) return;
        const saved = value.pandan ?? emptyPandanProgress();
        setProgress(saved);
        if (saved.blend >= pandanFlow.blend.length) setCompleted(true);
        else if (pandanBasesReady(saved) && saved.blend > 0) {
          setPart("blend");
          setIndex(pandanChapterIndex("blend", saved.blend));
        }
        setReady(true);
        sessionStorage.setItem("farm:v1:recent", "pandan");
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  function choose(next: PandanPart) {
    navigation.current++;
    changeScene(() => {
      setPart(next);
      setIndex(pandanChapterIndex(next, progress[next]));
      setSpeaking(true);
    });
  }
  async function advance() {
    if (!part) return;
    const token = navigation.current;
    const checkpoint = pandanStory[part][index].end;
    // Preserve the existing ordered server checkpoints, including partial saves on retry.
    for (let step = progress[part]; step < checkpoint; step++) {
      await advancePandan(part, step);
      setProgress((value) => ({ ...value, [part]: Math.max(value[part], step + 1) }));
    }
    if (token !== navigation.current) return;
    if (checkpoint === pandanFlow[part].length) {
      if (part === "blend") setCompleted(true);
      else {
        changeScene(() => {
          setPart(null);
          setIndex(0);
        });
      }
    } else if (part === "pandan" && pandanStory[part][index].kind === "harvest") {
      changeScene(() => setIndex(index + 1));
    } else setIndex(index + 1);
  }
  function restart() {
    navigation.current++;
    changeScene(() => {
      setProgress(emptyPandanProgress());
      setPart(null);
      setIndex(0);
      setCompleted(false);
      setReplay((v) => v + 1);
      setSpeaking(true);
    });
  }
  const step = part ? pandanStory[part][index] : undefined;
  const title = completed ? "斑斓椰奶已备好" : (step?.title ?? "从两份鲜香开始");
  const hint = completed
    ? "斑斓的清香，椰奶的柔润。冷藏后的这一杯，现在可以饮用了。"
    : (step?.hint ?? "先选一份原料来做吧。斑斓原汁与新鲜椰奶都备好后，再把它们合成一杯。");
  return (
    <main className="tea-world origin-world" aria-label="斑斓椰奶互动体验">
      <div
        className="tea-page tea-page--illustrated origin-page pandan-page"
        data-origin="pandan"
        data-part={part ?? "choose"}
        data-completed={completed}
      >
        <header className="tea-header">
          <button
            aria-label={part && !completed ? "返回原料选择" : "返回地图"}
            onClick={() => {
              if (part && !completed) {
                navigation.current++;
                changeScene(() => setPart(null));
              } else navigate("/");
            }}
          >
            <ArrowLeft />
          </button>
          <div>
            <p className="pandan-eyebrow">屯昌 · 林下香料园</p>
            <h1>{title}</h1>
            <span>斑斓椰奶 · {part ? partNames[part] : "两份原料，一杯清香"}</span>
          </div>
        </header>
        <section className="tea-story-space" aria-label="制作讲解">
          <div className="tea-perch" aria-hidden="true">
            <TeaPerch />
          </div>
          <button
            className="tea-bird"
            aria-label={speaking ? "收起讲解" : "听制作讲解"}
            onClick={() => setSpeaking((v) => !v)}
          >
            <TeaBird />
          </button>
          {speaking && (
            <div className="tea-speech">
              <TeaSpeechFrame />
              <p aria-live="polite">{hint}</p>
              <button aria-label="关闭讲解" onClick={() => setSpeaking(false)}>
                <X />
              </button>
            </div>
          )}
        </section>
        {!ready ? (
          <div className="pandan-load" role="status">
            {error || "正在准备香叶与椰子…"}
            {error && <button onClick={() => window.location.reload()}>重新载入</button>}
          </div>
        ) : completed ? (
          <>
            <svg className="tea-landscape" viewBox="0 0 862 1824" aria-label="完成的斑斓椰奶">
              <PandanFilmFinished />
            </svg>
            <nav className="pandan-finish" aria-label="体验完成">
              <CircleLink href="/" className="pandan-primary">
                返回地图 <ArrowLeft />
              </CircleLink>
              <CircleLink href="/mix?preset=pandan" className="pandan-primary">
                使用原料调饮 <ArrowRight />
              </CircleLink>
              <button onClick={restart}>
                <RotateCcw />
                重新体验
              </button>
            </nav>
          </>
        ) : !part ? (
          <>
            <svg className="tea-landscape" viewBox="0 0 862 1824" aria-label="香叶与老椰子">
              <PandanFilmChoice
                pandanDone={progress.pandan >= pandanFlow.pandan.length}
                coconutDone={progress.coconut >= pandanFlow.coconut.length}
              />
            </svg>
            <section className="pandan-choices" aria-label="选择先制作的原料">
              {(["pandan", "coconut"] as const).map((item) => {
                const done = progress[item] >= pandanFlow[item].length;
                return (
                  <button
                    key={item}
                    className="pandan-choice"
                    data-ready={done}
                    disabled={done}
                    onClick={() => choose(item)}
                  >
                    <span className="pandan-choice-number">
                      {done ? <Check /> : item === "pandan" ? "01" : "02"}
                    </span>
                    <strong>{partNames[item]}</strong>
                    <span>
                      {done
                        ? "已经备好"
                        : progress[item] > 0
                          ? `继续第 ${pandanChapterIndex(item, progress[item]) + 1} 幕`
                          : item === "pandan"
                            ? "采叶 · 清洗 · 打汁过滤"
                            : "开椰 · 取肉 · 打奶过滤"}
                    </span>
                    {!done && <ArrowRight />}
                  </button>
                );
              })}
              {pandanBasesReady(progress) && (
                <button className="pandan-combine pandan-primary" onClick={() => choose("blend")}>
                  两份原料已备好，开始调配 <ArrowRight />
                </button>
              )}
            </section>
          </>
        ) : (
          <PandanStage
            key={`${replay}:${part}:${index}`}
            part={part}
            index={index}
            onComplete={advance}
          />
        )}
      </div>
    </main>
  );
}
function PandanStage({
  part,
  index,
  onComplete,
}: {
  part: PandanPart;
  index: number;
  onComplete: () => Promise<void>;
}) {
  const stage = useRef<SVGSVGElement>(null);
  const step = pandanStory[part][index];
  const h = usePandanFilm(step, stage, onComplete);
  return (
    <>
      <svg
        ref={stage}
        className="tea-landscape pandan-film-landscape"
        viewBox="0 0 862 1824"
        data-testid="pandan-stage"
        data-part={part}
        data-step={step.kind}
        data-progress={h.input.toFixed(3)}
        data-elapsed={Math.round(h.elapsed)}
        data-ready={h.ready}
        data-working={h.holding || h.playing}
        data-paused={h.paused}
        data-picked={h.picked}
        data-saving={h.busy}
        data-complete={h.complete}
        aria-label={step.title}
      >
        <PandanFilmScene part={part} chapter={step} h={h} />
      </svg>
      <nav className="pandan-film-controls" aria-label="当前制作进度">
        <span>
          {partNames[part]} · {index + 1} / {pandanStory[part].length}
        </span>
        <div className="pandan-film-dots" aria-hidden="true">
          {pandanStory[part].map((_, i) => (
            <i key={i} data-current={i === index} data-done={i < index} />
          ))}
        </div>
        {(h.playing || h.elapsed < step.lead) && !h.complete && (
          <button onClick={h.pause} aria-label={h.paused ? "继续播放" : "暂停播放"}>
            {h.paused ? <Play /> : <Pause />}
            {h.paused ? "继续" : "暂停"}
          </button>
        )}
      </nav>
      <p className="pandan-film-key-help" id="pandan-key-help">
        键盘：回车或空格操作；揉洗、挤滤与搅拌可反复按方向键。
      </p>
      {h.error && (
        <div className="pandan-save-error" role="alert">
          <p>{h.error}</p>
          <button disabled={h.busy} onClick={() => void h.retry()}>
            {h.busy ? "正在保存…" : "重试保存进度"}
          </button>
        </div>
      )}
    </>
  );
}
