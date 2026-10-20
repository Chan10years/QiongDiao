"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import {
  cups,
  getCup,
  portionAmount,
  type DraftInput,
  type Portion,
  type VirtualSession,
} from "@/src/domain/virtual/model";
import { needsAttributes } from "@/src/domain/virtual/attributes";
import { estimateMix, shrinkToCapacity } from "@/src/domain/virtual/estimate";
import { CupTransition } from "./cup-transition";
import { Scene } from "./scene";
import { PortionControl } from "./portion-control";
import type { ScreenProps } from "./session-client";

export function Workbench({
  session,
  execute,
  busy,
  run,
  conflictSession,
  onAdoptServer,
  onRefreshConflict,
  attributeAttempts,
}: ScreenProps) {
  const [draft, setDraft] = useState<DraftInput>({
    cupId: session.draft.cupId,
    portions: session.draft.portions,
    preferences: session.draft.preferences,
  });
  const local = useRef(JSON.stringify(draft));
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const running = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState("已保存");
  const [saveError, setSaveError] = useState("");
  const [localConflict, setConflict] = useState(false);
  const conflict = localConflict || conflictSession !== undefined;
  const displayedSaveError =
    saveError ||
    (conflictSession !== undefined ? "其他页面已更新此配方，本地草稿已保留，请选择恢复方式。" : "");
  const conflictRef = useRef(false);
  const [localRecovery, setLocalRecovery] = useState<VirtualSession>();
  const recoverySession = conflictSession ?? localRecovery;
  const baseDraft = useRef<DraftInput>(session.draft);
  useEffect(() => {
    if (conflictSession === undefined) return;
    conflictRef.current = true;
    if (timer.current) clearTimeout(timer.current);
  }, [conflictSession]);
  const [hint, setHint] = useState("");
  const [focusedPortion, setFocusedPortion] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [poured, setPoured] = useState<Portion[]>([]);
  const [injection, setInjection] = useState<{
    initial: Portion[];
    target: Portion[];
    serial: number;
  } | null>(null);
  const injectionSerial = useRef(0);
  const resolveInjection = useRef<(() => void) | null>(null);
  const finishInjection = useCallback(() => resolveInjection.current?.(), []);
  const sessionRef = useRef(session);
  const appearanceRequested = useRef(false);
  const appearanceRunning = useRef<Promise<VirtualSession> | null>(null);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);
  useEffect(() => {
    if (appearanceRequested.current || !session.materials.some(needsAttributes)) return;
    const attemptKey = JSON.stringify([
      session.id,
      session.materials
        .filter(needsAttributes)
        .map((item) => item.id)
        .sort(),
    ]);
    if (attributeAttempts?.has(attemptKey)) return;
    attributeAttempts?.add(attemptKey);
    // Only the explicit AI action retries after this initial best-effort attempt.
    appearanceRequested.current = true;
    run(async () => {
      const pending = execute("estimate-attributes");
      appearanceRunning.current = pending;
      try {
        sessionRef.current = await pending;
      } finally {
        appearanceRunning.current = null;
      }
    });
  }, [session.id, session.materials, execute, run, attributeAttempts]);
  const save = useCallback(async () => {
    if (conflictRef.current) throw new Error("本地编辑已保留，请先选择恢复方式。");
    if (running.current) {
      await running.current;
      if (savedRevision.current === revision.current) return;
    }
    const task = (async () => {
      while (savedRevision.current !== revision.current) {
        const serial = revision.current;
        const input = JSON.parse(local.current) as DraftInput;
        setStatus("保存中");
        setSaveError("");
        try {
          sessionRef.current = await execute("mix-draft", {
            cupId: input.cupId,
            portions: input.portions,
            preferences: input.preferences,
          });
          baseDraft.current = sessionRef.current.draft;
          savedRevision.current = serial;
          setStatus(savedRevision.current === revision.current ? "已保存" : "未保存");
        } catch (error) {
          setStatus("保存失败");
          setSaveError(error instanceof Error ? error.message : "保存失败，请重试。");
          if (
            error instanceof Error &&
            "code" in error &&
            ["VERSION_CONFLICT", "PROPOSAL_STALE"].includes(String(error.code))
          ) {
            conflictRef.current = true;
            setConflict(true);
            if ("latestSession" in error && error.latestSession)
              setLocalRecovery(error.latestSession as VirtualSession);
            if (timer.current) clearTimeout(timer.current);
          }
          throw error;
        }
      }
    })();
    running.current = task;
    try {
      await task;
    } finally {
      running.current = null;
    }
  }, [execute]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function edit(next: DraftInput) {
    if (busy || injection || conflictRef.current) return;
    local.current = JSON.stringify(next);
    setDraft(next);
    revision.current++;
    setStatus("未保存");
    setHint("");
    if (timer.current) clearTimeout(timer.current);
    if (!conflict)
      timer.current = setTimeout(() => {
        save().catch(() => {});
      }, 500);
  }
  async function flush() {
    if (timer.current) clearTimeout(timer.current);
    if (conflictRef.current) throw new Error("本地编辑已保留，请先选择恢复方式。");
    await save();
  }
  const estimate = estimateMix(session.materials, draft, false);
  const cup = getCup(draft.cupId);
  const over = estimate.totalMl > cup.capacityMl;
  function amount(id: string, ml: number) {
    if (Number.isSafeInteger(ml) && ml >= 0 && ml <= 10000)
      edit({
        ...draft,
        portions: draft.portions.map((item) =>
          item.materialId === id ? { ...item, amountMl: ml } : item,
        ),
      });
  }
  async function simulate(ai: boolean, selectedId?: string) {
    // Serialize against the initial appearance request before saving or retrying it.
    if (appearanceRunning.current) await appearanceRunning.current.catch(() => {});
    await flush();
    const startRevision = revision.current;
    let proposalId: string | undefined;
    let target: Portion[];
    if (ai) {
      if (sessionRef.current.materials.some(needsAttributes)) {
        try {
          sessionRef.current = await execute("estimate-attributes");
        } catch (error) {
          if (
            error instanceof Error &&
            "code" in error &&
            !["PROVIDER_UNAVAILABLE", "INTERNAL_ERROR"].includes(String(error.code))
          )
            throw error;
          throw new Error("饮品属性补全失败，请重试 AI 一键调饮，或继续按配比手动调饮。", {
            cause: error,
          });
        }
      }
      if (revision.current !== startRevision) throw new Error("配比已变化，请重新获取建议。");
      if (
        sessionRef.current.materials.some(
          (item) => item.source !== "hainan_catalog" && !item.attributes.flavors?.length,
        )
      )
        throw new Error("饮品风味资料仍不完整，请重试 AI 一键调饮，或继续按配比手动调饮。");
      const proposed = await execute("mix-proposals", {
        draftVersion: sessionRef.current.draft.version,
      });
      if (revision.current !== startRevision) throw new Error("配比已变化，请重新获取建议。");
      sessionRef.current = proposed;
      proposalId = proposed.proposal!.id;
      target = proposed.proposal!.portions;
    } else {
      target = draft.portions.map((p) =>
        !selectedId ||
        p.materialId === selectedId ||
        poured.some((done) => done.materialId === p.materialId && portionAmount(done) > 0)
          ? p
          : { ...p, amountMl: 0 },
      );
    }
    const initial = ai ? [] : poured;
    estimateMix(session.materials, { ...draft, portions: target });
    setCollapsed(true);
    if (
      target.some(
        (p) =>
          portionAmount(p) >
          (initial.find((old) => old.materialId === p.materialId)
            ? portionAmount(initial.find((old) => old.materialId === p.materialId)!)
            : 0),
      )
    ) {
      await new Promise<void>((resolve) => {
        resolveInjection.current = resolve;
        setInjection({ initial, target, serial: ++injectionSerial.current });
      });
      resolveInjection.current = null;
    }
    setPoured(target);
    setInjection(null);
    const next = draft.portions.findIndex(
      (p) =>
        portionAmount(p) > 0 &&
        !target.some(
          (done) => done.materialId === p.materialId && portionAmount(done) === portionAmount(p),
        ),
    );
    if (!ai && next >= 0) {
      setFocusedPortion(next);
      return;
    }
    try {
      await execute("simulations", {
        draftVersion: sessionRef.current.draft.version,
        ...(proposalId ? { proposalId } : {}),
      });
    } catch (error) {
      if (ai) setPoured([]);
      throw error;
    }
  }
  const displayed =
    injection?.target ??
    draft.portions.map((p) => ({
      ...p,
      amountMl: poured.find((done) => done.materialId === p.materialId)?.amountMl ?? 0,
    }));
  const liquid = estimateMix(session.materials, { ...draft, portions: displayed }, false);
  const started = poured.some((p) => portionAmount(p) > 0);
  const nextIngredient = draft.portions.find(
    (p) =>
      portionAmount(p) > 0 &&
      !poured.some((done) => done.materialId === p.materialId && portionAmount(done) > 0),
  );
  const nextIngredientName = session.materials.find(
    (item) => item.id === nextIngredient?.materialId,
  )?.name;
  function portionCard(index: number) {
    const original = draft.portions[index];
    const portion =
      injection?.target.find((p) => p.materialId === original?.materialId) ?? original;
    if (!portion) return null;
    return (
      <PortionControl
        key={portion.materialId}
        drink={session.materials.find((item) => item.id === portion.materialId)!}
        portion={portion}
        capacity={cup.capacityMl}
        disabled={busy || Boolean(injection) || conflict}
        confirmDisabled={over}
        confirmed={poured.some((p) => p.materialId === portion.materialId && portionAmount(p) > 0)}
        onConfirm={() => {
          if (!over && portionAmount(portion) > 0) run(() => simulate(false, portion.materialId));
        }}
        onChange={(ml) => amount(portion.materialId, ml)}
        onSave={() => {
          save().catch(() => {});
        }}
        onFocus={() => setFocusedPortion(index)}
      />
    );
  }
  return (
    <Scene
      title="调一杯，试试看"
      status={conflict ? "保存冲突" : status}
      className="workbench-page"
      panelTitle="配料调整"
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      locked={busy}
      collapsedContent={
        <>
          <div className="peek-navigation">
            <button
              className="icon-button"
              aria-label="上一饮品"
              title="上一饮品"
              disabled={focusedPortion === 0}
              onClick={() => setFocusedPortion(focusedPortion - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            <span>
              {focusedPortion + 1} / {draft.portions.length}
            </span>
            <button
              className="icon-button"
              title="重新调配"
              aria-label="重新调配"
              disabled={busy || !started}
              onClick={() => setPoured([])}
            >
              <RotateCcw size={18} />
            </button>
            <button
              className="icon-button"
              title="AI 一键调饮"
              aria-label="AI 一键调饮"
              disabled={busy || conflict}
              onClick={() => run(() => simulate(true))}
            >
              <Sparkles size={18} />
            </button>
            <button
              className="icon-button"
              aria-label="下一饮品"
              title="下一饮品"
              disabled={focusedPortion >= draft.portions.length - 1}
              onClick={() => setFocusedPortion(focusedPortion + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          {portionCard(focusedPortion)}
          {displayedSaveError && (
            <p role="alert" className="peek-error">
              {displayedSaveError}
            </p>
          )}
        </>
      }
      onBack={() =>
        run(async () => {
          await flush();
          await execute("navigate", { target: "LOCAL_SELECTION" });
        })
      }
      visual={
        <section className="mix-preview" aria-label="配比预览">
          {session.recipeId === "pandan-coconut" && (
            <div className="pandan-mix-guide" role="status" data-testid="pandan-mix-guide">
              <div className="pandan-guide-heading">
                <span>斑斓椰奶</span>
                <span>1 : 1</span>
              </div>
              <p className="pandan-guide-status">
                {injection
                  ? "正在注入，稍等片刻…"
                  : started
                    ? `接着确认注入${nextIngredientName ?? "剩余原料"}，完成这一杯。`
                    : "先确认注入斑斓原液，再加入椰奶。"}
              </p>
              <div className="pandan-guide-steps">
                <div className={!started ? "is-current" : "is-done"}>
                  <span className="pandan-guide-number">1</span>
                  <span>斑斓原液</span>
                  <strong>
                    120 <small>ml</small>
                  </strong>
                </div>
                <div className={started ? "is-current" : ""}>
                  <span className="pandan-guide-number">2</span>
                  <span>椰奶</span>
                  <strong>
                    120 <small>ml</small>
                  </strong>
                </div>
              </div>
            </div>
          )}
          <CupTransition
            injectionSpace
            key={injection?.serial ?? "rest"}
            cupId={draft.cupId}
            portions={displayed}
            materials={session.materials}
            color={liquid.estimatedColor}
            opacity={liquid.estimatedOpacity}
            play={Boolean(injection)}
            initialPortions={injection?.initial}
            onFinish={finishInjection}
          />
        </section>
      }
    >
      <section className="mix-controls">
        <div className="cup-selector" role="group" aria-label="杯型">
          {cups.map((item) => (
            <button
              key={item.id}
              aria-pressed={draft.cupId === item.id}
              disabled={busy}
              onClick={() => {
                setPoured([]);
                edit({ ...draft, cupId: item.id });
              }}
            >
              <span className={`mini-cup mini-cup-${item.id}`} aria-hidden="true" />
              <strong>{item.name}</strong>
              <small>{item.capacityMl} ml</small>
            </button>
          ))}
        </div>
        {over && (
          <div className="capacity-warning" role="alert">
            <p>超出杯容量 {estimate.totalMl - cup.capacityMl} ml</p>
            <button
              disabled={busy}
              onClick={() => {
                const portions = shrinkToCapacity(draft.portions, cup.capacityMl);
                setPoured([]);
                const zeroed = portions.filter(
                  (p) =>
                    p.amountMl === 0 &&
                    draft.portions.find((old) => old.materialId === p.materialId)!.amountMl > 0,
                );
                edit({ ...draft, portions });
                setHint(
                  zeroed.length
                    ? `${zeroed.map((p) => session.materials.find((m) => m.id === p.materialId)!.name).join("、")}缩减后为 0 ml`
                    : "已等比例缩减到杯容量",
                );
              }}
            >
              等比例缩减到杯容量
            </button>
          </div>
        )}
        {hint && <p role="status">{hint}</p>}
        <div className="section-heading">
          <h2>我的配料</h2>
          <button
            className="text-button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await flush();
                await execute("navigate", { target: "LOCAL_SELECTION" });
              })
            }
            aria-label="调整饮品"
          >
            <SlidersHorizontal size={18} />
            调整饮品
          </button>
        </div>
        <div className="portion-list">{draft.portions.map((_, index) => portionCard(index))}</div>
        {started && (
          <button className="text-button" disabled={busy} onClick={() => setPoured([])}>
            <RotateCcw size={18} />
            重新调配
          </button>
        )}
        {displayedSaveError && (
          <div role="alert" className="save-error">
            <p>{displayedSaveError}</p>
            {conflict ? (
              <>
                <p>
                  本地草稿已保留：
                  {draft.portions
                    .map(
                      (p) =>
                        `${session.materials.find((m) => m.id === p.materialId)?.name ?? p.materialId} ${p.amountMl} ml`,
                    )
                    .join("、")}
                  。
                </p>
                {!recoverySession && onRefreshConflict && (
                  <button disabled={busy} onClick={() => run(onRefreshConflict)}>
                    重新获取服务器内容
                  </button>
                )}
                {recoverySession && (
                  <>
                    <p>
                      服务器当前饮品：
                      {recoverySession.materials
                        .map(
                          (m) =>
                            `${m.name} ${recoverySession.draft.portions.find((p) => p.materialId === m.id)?.amountMl ?? 0} ml`,
                        )
                        .join("、")}
                      。
                    </p>
                    {draft.portions
                      .filter((p) => !recoverySession.materials.some((m) => m.id === p.materialId))
                      .map((p) => (
                        <p key={p.materialId}>
                          {session.materials.find((m) => m.id === p.materialId)?.name ??
                            p.materialId}{" "}
                          {p.amountMl} ml 已被服务器移除，重新应用时不会重新加入。
                        </p>
                      ))}
                    <p>
                      {recoverySession.state === "WORKBENCH"
                        ? "重新应用仅修改仍在服务器中的同 ID 饮品用量及本地改过的杯型；新饮品和未修改的项目保留服务器内容。"
                        : "服务器已离开调饮台，请采用服务器内容；当前草稿仍保留在这里供核对。"}
                    </p>
                  </>
                )}
                <button
                  disabled={
                    busy ||
                    !recoverySession ||
                    recoverySession.state !== "WORKBENCH" ||
                    !onAdoptServer
                  }
                  onClick={() => {
                    if (!recoverySession || recoverySession.state !== "WORKBENCH" || !onAdoptServer)
                      return;
                    const latest = recoverySession;
                    const next: DraftInput = {
                      cupId:
                        draft.cupId !== baseDraft.current.cupId ? draft.cupId : latest.draft.cupId,
                      preferences:
                        JSON.stringify(draft.preferences) !==
                        JSON.stringify(baseDraft.current.preferences)
                          ? draft.preferences
                          : latest.draft.preferences,
                      portions: latest.draft.portions.map((serverPortion) => {
                        const edited = draft.portions.find(
                          (p) => p.materialId === serverPortion.materialId,
                        );
                        const original = baseDraft.current.portions.find(
                          (p) => p.materialId === serverPortion.materialId,
                        );
                        return edited && original && edited.amountMl !== original.amountMl
                          ? edited
                          : serverPortion;
                      }),
                    };
                    // Commit the new materials and matching draft in the same React event.
                    onAdoptServer(latest);
                    sessionRef.current = latest;
                    baseDraft.current = latest.draft;
                    local.current = JSON.stringify(next);
                    setDraft(next);
                    setPoured([]);
                    setFocusedPortion(0);
                    setLocalRecovery(undefined);
                    conflictRef.current = false;
                    setConflict(false);
                    revision.current++;
                    run(save);
                  }}
                >
                  将保留的本地编辑重新应用
                </button>
                <button
                  disabled={busy || !recoverySession || !onAdoptServer}
                  onClick={() => {
                    if (!recoverySession || !onAdoptServer) return;
                    onAdoptServer(recoverySession);
                    sessionRef.current = recoverySession;
                    baseDraft.current = recoverySession.draft;
                    local.current = JSON.stringify(recoverySession.draft);
                    setDraft(recoverySession.draft);
                    setPoured([]);
                    setFocusedPortion(0);
                    savedRevision.current = revision.current;
                    conflictRef.current = false;
                    setConflict(false);
                    setLocalRecovery(undefined);
                    setSaveError("");
                    setStatus("已保存");
                  }}
                >
                  采用服务器内容
                </button>
              </>
            ) : (
              <button onClick={() => run(save)}>重试保存</button>
            )}
          </div>
        )}
        <div className="island-actions">
          <button
            className="primary"
            disabled={busy || !estimate.totalMl || over || conflict}
            onClick={() => run(() => simulate(false))}
          >
            按配比调饮
            <ArrowRight />
          </button>
          <button disabled={busy || conflict} onClick={() => run(() => simulate(true))}>
            <Sparkles />
            {busy ? "正在处理" : "AI 一键调饮"}
          </button>
        </div>
      </section>
    </Scene>
  );
}
