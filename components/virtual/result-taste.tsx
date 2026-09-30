"use client";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { RotateCcw, ArrowLeft, ArrowRight, House } from "lucide-react";
import { Glass } from "./glass";
import { Scene } from "./scene";
import type { ScreenProps } from "./session-client";
import { portionAmount, portionUnit, type MixResult } from "@/src/domain/virtual/model";
import { MakingGuide } from "./making-guide";
import { getFarmPreset } from "@/src/domain/agriculture/presets";
import { useCircleNavigation } from "../agriculture/circle-transition";
export function PortionTable({ result }: { result: MixResult }) {
  return (
    <div className="result-portions">
      {result.portions
        .filter((p) => portionAmount(p) > 0)
        .map((portion) => (
          <div
            key={portion.materialId}
            style={
              {
                "--portion-share": `${result.totalMl > 0 ? (portion.amountMl / result.totalMl) * 100 : 0}%`,
              } as CSSProperties
            }
          >
            <span>{result.materials.find((item) => item.id === portion.materialId)?.name}</span>
            <strong>
              {portionAmount(portion)} {portionUnit(portion)}
            </strong>
            <span>{`${result.totalMl > 0 ? Number(((portion.amountMl / result.totalMl) * 100).toFixed(1)) : 0}%`}</span>
          </div>
        ))}
    </div>
  );
}
export function ResultView({ session, execute, busy, run }: ScreenProps) {
  const navigate = useCircleNavigation();
  const result = session.result!;
  const [animation, setAnimation] = useState(0);
  const [play, setPlay] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [making, setMaking] = useState(false);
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
  if (making)
    return <MakingGuide key={result.id} result={result} onClose={() => setMaking(false)} />;
  return (
    <Scene
      title="这一杯，会是什么味道？"
      subtitle="虚拟预估"
      className="result-page"
      panelTitle="这杯的配方"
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
        {session.presetId && (
          <p className="result-origin">{getFarmPreset(session.presetId)?.name} · 自选配方</p>
        )}
        <section className="result-flavor-card">
          <h2>预计风味</h2>
          <div className="flavor-tags">
            {result.flavorTags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <p className="result-estimate-note">{result.summary}</p>
        </section>
        <section>
          <div className="result-section-heading">
            <h2>这一杯的配比</h2>
            <span>共 {result.totalMl} ml</span>
          </div>
          <PortionTable result={result} />

          {result.estimatedAbv !== null && (
            <p className="result-abv">
              酒精度预估 <strong>{Number(result.estimatedAbv.toFixed(1))}%</strong>
            </p>
          )}
        </section>
        {result.missingAttributes.length > 0 && (
          <details className="missing-info">
            <summary>部分饮品资料不足</summary>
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
          <button className="primary" disabled={busy || play} onClick={() => setMaking(true)}>
            按步骤实际制作 <ArrowRight />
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
            onClick={() => navigate("/")}
          >
            <House />
            返回地图
          </button>
        </div>
      </section>
    </Scene>
  );
}
