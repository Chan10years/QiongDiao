"use client";
import { useCallback, useEffect, useState } from "react";
import { RotateCcw, ArrowLeft, ArrowRight, Sparkles, Check, House } from "lucide-react";
import { Glass } from "./glass";
import { Scene } from "./scene";
import type { ScreenProps } from "./session-client";
import type { MixResult } from "@/src/domain/virtual/model";
export function PortionTable({ result }: { result: MixResult }) {
  return (
    <div className="result-portions">
      {result.portions
        .filter((p) => p.amountMl > 0)
        .map((portion) => (
          <div key={portion.materialId}>
            <span>{result.materials.find((item) => item.id === portion.materialId)?.name}</span>
            <strong>{portion.amountMl} ml</strong>
            <span>{((portion.amountMl / result.totalMl) * 100).toFixed(1)}%</span>
          </div>
        ))}
    </div>
  );
}
export function ResultView({ session, execute, busy, run }: ScreenProps) {
  const result = session.result!;
  const [animation, setAnimation] = useState(0);
  const [play, setPlay] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const key = `animate:${session.id}`;
    if (sessionStorage.getItem(key) === result.id) {
      sessionStorage.removeItem(key);
      const timer = setTimeout(() => {
        setCollapsed(true);
        setPlay(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [session.id, result.id]);
  const finish = useCallback(() => {
    setPlay(false);
    setCollapsed(false);
  }, []);
  return (
    <Scene
      title="这一杯，会是什么味道？"
      subtitle={`虚拟预估 · V${result.recipeVersion}`}
      className="result-page"
      locked={busy || play}
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      collapsedContent={<PortionTable result={result} />}
      onBack={() => run(() => execute("navigate", { target: "WORKBENCH" }))}
      visual={
        <section className="result-visual">
          <Glass
            injectionSpace
            key={animation}
            cupId={result.cup.id}
            portions={result.portions}
            materials={result.materials}
            color={result.estimatedColor}
            opacity={result.estimatedOpacity}
            play={play}
            onFinish={finish}
          />
          {!play && (
            <p className="volume-readout">
              {result.totalMl} ml · {result.cup.name}
            </p>
          )}
          {!play && (
            <button
              className="icon-button"
              aria-label="重播调饮"
              title="重播调饮"
              onClick={() => {
                setAnimation(animation + 1);
                setCollapsed(true);
                setPlay(true);
              }}
            >
              <RotateCcw />
            </button>
          )}
        </section>
      }
    >
      <section className="result-information">
        <section>
          <h2>预计风味</h2>
          <div className="flavor-tags">
            {result.flavorTags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <p>{result.summary}</p>
        </section>
        <section>
          <h2>这一杯的配比</h2>
          <PortionTable result={result} />
          {result.estimatedAbv !== null && (
            <p>酒精度估算 {Number(result.estimatedAbv.toFixed(1))}%</p>
          )}
        </section>
        {result.missingAttributes.length > 0 && (
          <details className="missing-info">
            <summary>
              {result.missingAttributes.every((item) => item.endsWith("过敏原资料未知"))
                ? "过敏原资料待核实"
                : "部分饮品资料不足"}
            </summary>
            {result.missingAttributes.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </details>
        )}
        {result.safety.hits.map((hit) => (
          <p key={hit.ruleId} className="capacity-warning">
            {hit.reason}
          </p>
        ))}
        <div className="island-actions">
          <button
            className="primary"
            disabled={busy || play}
            onClick={() => run(() => execute("navigate", { target: "TASTE_FEEDBACK" }))}
          >
            实际尝过，调一版
            <ArrowRight />
          </button>
          <button
            disabled={busy || play}
            onClick={() => run(() => execute("navigate", { target: "WORKBENCH" }))}
          >
            <ArrowLeft />
            返回调整
          </button>
          <button
            disabled={busy || play}
            onClick={() => {
              // The live flow changes history without remounting; reload home to reset its session.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/");
            }}
          >
            <House />
            返回初始页
          </button>
        </div>
      </section>
    </Scene>
  );
}
const dimensions = [
  { key: "sweetness", title: "甜味", labels: ["少甜一点", "保持", "甜一点"] },
  { key: "acidity", title: "酸味", labels: ["柔和一点", "保持", "酸一点"] },
  { key: "body", title: "口感", labels: ["清爽一点", "保持", "浓郁一点"] },
  { key: "alcoholIntensity", title: "酒感", labels: ["轻一点", "保持", "明显一点"] },
] as const;
export function TasteView({ session, execute, busy, run }: ScreenProps) {
  const result = session.result!;
  const [deltas, setDeltas] = useState(
    session.feedback?.deltas ?? { sweetness: 0, acidity: 0, body: 0, alcoholIntensity: 0 },
  );
  const [notes, setNotes] = useState(session.feedback?.notes ?? "");
  const [consistency, setConsistency] = useState(session.feedback?.consistency ?? "same");
  const changed = Object.values(deltas).some(Boolean) || Boolean(notes.trim());
  async function feedback(satisfied: boolean) {
    const saved = await execute("taste-feedback", {
      resultId: result.id,
      recipeId: result.recipeId,
      tasted: true,
      consistency,
      deltas,
      notes,
      satisfied,
    });
    if (!satisfied && consistency === "same")
      await execute("taste-proposals", { feedbackId: saved.feedback!.id });
  }
  if (session.state === "TASTE_PROPOSAL") {
    const proposal = session.proposal!;
    const next = result.recipeVersion + 1;
    return (
      <Scene
        title="下一杯，再合口一点"
        subtitle={`V${result.recipeVersion} → V${next} 建议 · 尚未采用`}
        className="taste-page"
        onBack={() => run(() => execute("navigate", { target: "RESULT" }))}
      >
        <section className="taste-content">
          <h2>你希望的变化</h2>
          <div className="flavor-tags">
            {dimensions
              .filter((d) => session.feedback!.deltas[d.key] !== 0)
              .map((d) => (
                <span key={d.key}>{d.labels[session.feedback!.deltas[d.key] + 1]}</span>
              ))}
          </div>
          <h2>AI 调整思路</h2>
          <p>{proposal.reason}</p>
          {proposal.unmetGoals.map((goal) => (
            <p key={goal}>{goal}</p>
          ))}
          <details>
            <summary>查看配方用量</summary>
            {proposal.portions.map((p) => (
              <p key={p.materialId}>
                {session.materials.find((m) => m.id === p.materialId)?.name}：{p.amountMl} ml
              </p>
            ))}
          </details>
        </section>
        <div className="island-actions">
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await execute("accept-taste", { proposalId: proposal.id });
              })
            }
          >
            采用 V{next}，预览调饮
            <ArrowRight />
          </button>
          <button
            disabled={busy}
            onClick={() => run(() => execute("navigate", { target: "RESULT" }))}
          >
            保留 V{result.recipeVersion}
          </button>
        </div>
      </Scene>
    );
  }
  return (
    <Scene
      title="下一杯，你想怎么调？"
      subtitle={`已试饮 · V${result.recipeVersion}`}
      className="taste-page"
      onBack={() => run(() => execute("navigate", { target: "RESULT" }))}
      visual={
        <section className="taste-preview" aria-label="当前配方预览">
          <Glass
            cupId={result.cup.id}
            portions={result.portions}
            materials={result.materials}
            color={result.estimatedColor}
            opacity={result.estimatedOpacity}
          />
          <p className="preview-note">
            {result.totalMl} ml · {result.cup.name}
          </p>
        </section>
      }
    >
      <section className="taste-content taste-feedback-content">
        {dimensions
          .filter(
            (dimension) => dimension.key !== "alcoholIntensity" || (result.estimatedAbv ?? 0) > 0,
          )
          .map((dimension) => (
            <fieldset key={dimension.key}>
              <legend>{dimension.title}</legend>
              <div className="segmented">
                {dimension.labels.map((label, index) => (
                  <button
                    key={label}
                    aria-pressed={deltas[dimension.key] === index - 1}
                    onClick={() =>
                      setDeltas({ ...deltas, [dimension.key]: (index - 1) as -1 | 0 | 1 })
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        <details>
          <summary>还有别的感受？（选填）</summary>
          <textarea
            aria-label="其他感受"
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </details>
        <details>
          <summary>与配方不一致？</summary>
          <label>
            实际制作情况
            <select
              value={consistency}
              onChange={(e) => setConsistency(e.target.value as typeof consistency)}
            >
              <option value="same">按这份配方制作，使用了全部非零材料</option>
              <option value="changed">更换、遗漏了材料或改变比例</option>
              <option value="uncertain">无法确定实际做法</option>
            </select>
          </label>
        </details>
        {consistency !== "same" && (
          <p role="status">请先回工作台修正实际配方；目前不能生成精确的下一版。</p>
        )}
      </section>
      <div className="island-actions">
        <button
          className="primary"
          disabled={busy || !changed || consistency !== "same"}
          onClick={() => run(() => feedback(false))}
        >
          <Sparkles />
          {busy ? "正在调整" : "让 AI 调一版"}
        </button>
        {consistency !== "same" && (
          <button
            onClick={() =>
              run(async () => {
                await execute("taste-feedback", {
                  resultId: result.id,
                  recipeId: result.recipeId,
                  tasted: true,
                  consistency,
                  deltas,
                  notes,
                  satisfied: false,
                });
                await execute("navigate", { target: "WORKBENCH" });
              })
            }
          >
            返回工作台修正
          </button>
        )}
        <button disabled={busy} onClick={() => run(() => feedback(true))}>
          <Check />
          现在就挺好
        </button>
      </div>
    </Scene>
  );
}
