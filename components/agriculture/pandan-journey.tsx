"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import type { FarmExperience } from "@/src/domain/agriculture/presets";
import { getExperience, advanceExperience } from "./experience-client";
import { CircleLink, useCircleNavigation, useCircleSceneAction } from "./circle-transition";
import { TeaBird, TeaPerch, TeaSpeechFrame } from "./tea-art";
import { FarmReadingLink, FarmStoryLayout } from "./farm-reading";
import { PandanScene } from "./pandan-scene";
import "./tea-journey.css";
import "./farm-finish.css";
import "./pandan-journey.css";

export function PandanJourney({ preset }: { preset: FarmExperience }) {
  const navigate = useCircleNavigation();
  const transitionScene = useCircleSceneAction();
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [speaking, setSpeaking] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [replay, setReplay] = useState(0);
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    getExperience()
      .then((value) => {
        if (!mounted.current) return;
        setIndex(Math.min(value.progress.pandan ?? 0, 5));
        setDone(value.completed.includes("pandan"));
        setReady(true);
        sessionStorage.setItem("farm:v1:recent", "pandan");
      })
      .catch((e) => {
        if (mounted.current) setError(e.message);
      });
    return () => {
      mounted.current = false;
    };
  }, []);
  const advance = useCallback(
    async (signal?: AbortSignal) => {
      if (pending.current || signal?.aborted || !mounted.current) return;
      pending.current = true;
      setSaving(true);
      setError("");
      try {
        await advanceExperience("pandan", index, signal);
        if (signal?.aborted || !mounted.current) return;
        if ([2, 5].includes(index)) setDone(true);
        else {
          setIndex(index + 1);
          setSpeaking(true);
        }
      } catch (e) {
        if (!signal?.aborted && mounted.current)
          setError(e instanceof Error ? e.message : "保存失败，请重试。");
      } finally {
        pending.current = false;
        if (mounted.current) setSaving(false);
      }
    },
    [index],
  );
  const step = preset.steps[index];
  const final = done && index === 5;
  const title = done
    ? index === 2
      ? "斑兰原液已解锁"
      : index === 5
        ? "椰奶已解锁"
        : "斑兰椰奶已完成"
    : step.title;
  return (
    <FarmStoryLayout preset={preset} index={index}>
      <main className="tea-world pandan-world" aria-label="斑兰椰奶互动体验">
        <div
          className="tea-page tea-page--illustrated pandan-page"
          data-scene={index}
          data-completed={done}
        >
          <header className="tea-header pandan-header">
            <button aria-label="返回地图" onClick={() => navigate("/")}>
              <ArrowLeft />
            </button>
            <div>
              <h1>{title}</h1>
              <span>
                {index < 3 ? "屯昌 · 林下香料园" : index < 6 ? "椰肉的醇香" : "饮料预设 · 斑兰椰奶"}
              </span>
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
              onClick={() => setSpeaking(!speaking)}
            >
              <TeaBird />
            </button>
            {speaking && (
              <div className="tea-speech" id="pandan-speech">
                <TeaSpeechFrame />
                <button aria-label="关闭讲解" onClick={() => setSpeaking(false)}>
                  <X />
                </button>
                <p>{step.culture}</p>
                <FarmReadingLink />
              </div>
            )}
          </section>
          <p id="pandan-key-help" className="pandan-key-help">
            键盘：回车或空格操作物件；倒水时按住，松开停止，Escape 取消。
          </p>
          {ready ? (
            <PandanScene
              key={`${index}:${replay}`}
              index={index}
              action={step.action}
              completed={final}
              onComplete={advance}
            />
          ) : (
            <div className="pandan-loading" role="status">
              {error || "正在走进香料园…"}
              {error && <button onClick={() => window.location.reload()}>重新载入</button>}
            </div>
          )}
          {error && ready && (
            <div className="pandan-status" role="alert">
              <p>{error}</p>
              <button disabled={saving} onClick={() => void advance()}>
                重试保存进度
              </button>
            </div>
          )}
          {saving && (
            <span className="pandan-saving" role="status">
              正在保存…
            </span>
          )}
          {done && (
            <nav
              className="tea-finish farm-finish pandan-finish"
              data-testid="pandan-finish"
              aria-label="体验完成"
            >
              <CircleLink className="tea-finish-secondary" href="/">
                <ArrowLeft aria-hidden="true" />
                返回地图
              </CircleLink>
              {final ? (
                <CircleLink
                  className="tea-finish-primary"
                  href="/mix?preset=pandan&recipe=pandan-coconut"
                >
                  去调饮 <ArrowRight size={18} />
                </CircleLink>
              ) : (
                <button
                  className="tea-finish-primary"
                  onClick={() => {
                    const nextScene = () => {
                      setDone(false);
                      setIndex(index + 1);
                      setSpeaking(true);
                    };
                    if (index === 2) transitionScene(nextScene);
                    else nextScene();
                  }}
                >
                  继续制作{index === 2 ? "椰奶" : "斑兰椰奶"}
                  <ArrowRight size={18} />
                </button>
              )}
              {!final && (
                <CircleLink className="tea-finish-restart" href="/mix">
                  使用已解锁原料
                </CircleLink>
              )}
              {final && (
                <button
                  className="tea-finish-restart"
                  onClick={() => {
                    setIndex(0);
                    setDone(false);
                    setError("");
                    setReplay(replay + 1);
                    setSpeaking(true);
                  }}
                >
                  <RotateCcw size={15} />
                  重新体验
                </button>
              )}
            </nav>
          )}
        </div>
      </main>
    </FarmStoryLayout>
  );
}
