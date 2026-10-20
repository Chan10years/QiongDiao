"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { TabletopPosition, type SceneGeometry } from "./tabletop-position";
import { createRequestId } from "@/src/domain/id";
import { getExperience } from "../agriculture/experience-client";
import Link from "next/link";
import { X } from "lucide-react";
import { FLOW_VERSION, type VirtualSession } from "@/src/domain/virtual/model";
import { IslandHome } from "./home";
import { Scene } from "./scene";
import { Capture, Confirm, Selection } from "./capture-confirm";
import { Workbench } from "./workbench";
import { ResultView } from "./result-taste";
import { VirtualAiConfigSchema, type VirtualAiConfig } from "@/src/domain/virtual/ai-config";
import { getFarmPreset, type PresetId } from "@/src/domain/agriculture/presets";
const AI_CONFIG_STORAGE_KEY = "virtual-ai-config";
const aiActions = new Set(["recognition", "estimate-attributes", "mix-proposals"]);
// Scenes that raise their sheet when the user arrives from another scene.
const raisedOnEntry = new Set(["CONFIRM", "LOCAL_SELECTION", "WORKBENCH"]);
export type Execute = (action: string, body?: Record<string, unknown>) => Promise<VirtualSession>;
export class ClientError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: { ruleId: string; reason: string }[],
    public latestSession?: VirtualSession,
  ) {
    super(message);
  }
}
export function VirtualSessionClient({
  id,
  presetId,
  initialRecipeId,
}: {
  id?: string;
  presetId?: PresetId;
  initialRecipeId?: string;
}) {
  const tabletopPosition = useRef<SceneGeometry | null>(null);
  const attributeAttempts = useRef(new Set<string>());
  const [entered, setEntered] = useState(true);
  const autoStarted = useRef(false);
  const startRequest = useRef<string | null>(null);
  const starting = useRef(false);
  const [session, setSession] = useState<VirtualSession | null>(null);
  const current = useRef<VirtualSession | null>(null);
  const pendingConflict = useRef<VirtualSession | null | undefined>(undefined);
  const [conflictSession, setConflictSession] = useState<VirtualSession | null>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const runningOperations = useRef(0);
  const [sceneEntry, setSceneEntry] = useState<{ state: string; raised: boolean }>({
    state: "",
    raised: false,
  });
  const [aiConfig, setAiConfig] = useState<VirtualAiConfig | null>(null);
  const [warning, setWarning] = useState<{
    hits: { ruleId: string; reason: string }[];
    action: string;
    body: Record<string, unknown>;
  } | null>(null);
  const pending = useRef(new Map<string, string>());
  useEffect(() => {
    const saved = sessionStorage.getItem(AI_CONFIG_STORAGE_KEY);
    if (!saved) return;
    try {
      const parsed = VirtualAiConfigSchema.safeParse(JSON.parse(saved));
      if (parsed.success) queueMicrotask(() => setAiConfig(parsed.data));
      else sessionStorage.removeItem(AI_CONFIG_STORAGE_KEY);
    } catch {
      sessionStorage.removeItem(AI_CONFIG_STORAGE_KEY);
    }
  }, []);
  const receive = useCallback((s: VirtualSession) => {
    if (!current.current || s.version >= current.current.version) {
      current.current = s;
      setSession(s);
    }
    return s;
  }, []);
  const fetchSession = useCallback(async () => {
    const response = await fetch(`/api/virtual/sessions/${current.current?.id ?? id}`, {
      cache: "no-store",
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error.message);
    return body.data as VirtualSession;
  }, [id]);
  const refresh = useCallback(async () => receive(await fetchSession()), [fetchSession, receive]);
  const onRefreshConflict = useCallback(async () => {
    const latest = await fetchSession();
    pendingConflict.current = latest;
    setConflictSession(latest);
    return latest;
  }, [fetchSession]);
  const onAdoptServer = useCallback(
    (latest: VirtualSession) => {
      pendingConflict.current = undefined;
      setConflictSession(undefined);
      receive(latest);
    },
    [receive],
  );
  useEffect(() => {
    if (id) refresh().catch((error) => setError(error.message));
  }, [id, refresh]);
  useEffect(() => {
    // Keep the live scene mounted; the URL still restores the session on refresh.
    if (!id && session && session.state !== "SCAN")
      window.history.replaceState(null, "", `/mix/${session.id}`);
  }, [id, session]);
  const execute: Execute = useCallback(
    async (action, payload = {}) => {
      if (pendingConflict.current !== undefined)
        throw new ClientError(
          "本地编辑已保留，请先选择恢复方式。",
          "VERSION_CONFLICT",
          undefined,
          pendingConflict.current ?? undefined,
        );
      const expectedVersion = current.current!.version;
      const key = JSON.stringify({ action, expectedVersion, payload });
      const requestId = pending.current.get(key) ?? createRequestId();
      pending.current.set(key, requestId);
      const response = await fetch(`/api/virtual/sessions/${current.current!.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          expectedVersion,
          ...payload,
          ...(aiConfig && aiActions.has(action) ? { aiConfig } : {}),
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        if (body.error.code !== "REQUEST_IN_PROGRESS") pending.current.delete(key);
        if (body.error.code === "SAFETY_WARNING_REQUIRED")
          setWarning({ hits: body.error.details, action, body: payload });
        let latestSession: VirtualSession | undefined;
        if (["VERSION_CONFLICT", "PROPOSAL_STALE"].includes(body.error.code)) {
          // A Workbench draft belongs to its original materials and state. Receiving
          // the new snapshot here would either invalidate it or unmount its owner.
          if (current.current?.state === "WORKBENCH") {
            pendingConflict.current = null;
            // Keep the conflict code even if refreshing fails. The user can fetch
            // again without losing their draft or issuing another stale mutation.
            try {
              latestSession = await fetchSession();
            } catch {
              /* recover below */
            }
            pendingConflict.current = latestSession ?? null;
            setConflictSession(latestSession ?? null);
          } else latestSession = await refresh();
        }
        throw new ClientError(
          body.error.message,
          body.error.code,
          body.error.details,
          latestSession,
        );
      }
      pending.current.delete(key);
      return receive(body.data);
    },
    [aiConfig, receive, fetchSession, refresh],
  );
  const run = useCallback(async (operation: () => Promise<unknown>) => {
    runningOperations.current++;
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (error) {
      setError(error instanceof Error ? error.message : "网络中断，请重试。");
    } finally {
      runningOperations.current--;
      setBusy(runningOperations.current > 0);
    }
  }, []);
  const start = useCallback(async () => {
    if (starting.current || busy) return;
    setEntered(true);
    if (session) return;
    starting.current = true;
    await run(async () => {
      try {
        startRequest.current ??= createRequestId();
        const experience = await getExperience();
        const response = await fetch("/api/virtual/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestId: startRequest.current,
            flowVersion: FLOW_VERSION,
            experienceId: experience.id,
            ...(presetId ? { presetId } : {}),
          }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error.message);
        receive(body.data);
        // Query parameters only request loading; the server checks earned recipe and materials.
        if (initialRecipeId) await execute("load-recipe", { recipeId: initialRecipeId });
      } catch (error) {
        setEntered(false);
        throw error;
      } finally {
        starting.current = false;
      }
    });
  }, [busy, session, run, presetId, receive, initialRecipeId, execute]);
  useEffect(() => {
    // The finished preset is already the user's start action; do not add another entry screen.
    if (!id && !autoStarted.current) {
      autoStarted.current = true;
      void start();
    }
  }, [presetId, id, start]);
  if (!session)
    return (
      <Scene title="海南风味">
        <div className="empty-state" role="status">
          {error || "正在载入调饮台"}
          {error && <button onClick={() => (id ? run(refresh) : start())}>重试</button>}
        </div>
      </Scene>
    );
  if (session?.recoveryRequired)
    return (
      <Scene title="重新选择液体">
        <p>旧记录已保留，其中包含旧版材料或配方。请开始新的液体调饮。</p>
        <Link className="farm-primary" href="/mix">
          重新选择材料
        </Link>
        <Link href="/">返回地图</Link>
      </Scene>
    );
  if (session.state !== sceneEntry.state)
    setSceneEntry({
      state: session.state,
      raised: sceneEntry.state !== "" && raisedOnEntry.has(session.state),
    });
  const props = {
    attributeAttempts: attributeAttempts.current,
    session: session!,
    execute,
    busy,
    run,
    conflictSession,
    onAdoptServer,
    onRefreshConflict,
  };
  return (
    <div
      className="virtual-session-shell"
      data-scene-entry={sceneEntry.raised ? "raise" : undefined}
    >
      <TabletopPosition.Provider value={tabletopPosition}>
        {(!session || session.state === "SCAN") && (
          <IslandHome
            presetName={getFarmPreset(session?.presetId ?? presetId)?.name}
            capture={entered}
            hasPhoto={Boolean(session?.imageId)}
            busy={busy || Boolean(session && session.state !== "SCAN")}
            onStart={start}
            onBack={() => {
              run(() => execute("navigate", { target: "LOCAL_SELECTION" }));
              setError("");
            }}
            aiConfig={aiConfig}
            onSaveAiConfig={(config) => {
              sessionStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(config));
              setAiConfig(config);
            }}
            onResetAiConfig={() => {
              sessionStorage.removeItem(AI_CONFIG_STORAGE_KEY);
              setAiConfig(null);
            }}
          >
            {session?.state === "SCAN" && <Capture {...props} receive={receive} />}
            {session && session.state !== "SCAN" && (
              <p className="entry-preparing" role="status">
                正在确认饮品
              </p>
            )}
          </IslandHome>
        )}
        {session?.state === "CONFIRM" && <Confirm {...props} />}
        {session?.state === "LOCAL_SELECTION" && <Selection {...props} />}
        {session?.state === "WORKBENCH" && <Workbench {...props} />}
        {session?.state === "RESULT" && <ResultView {...props} />}
      </TabletopPosition.Provider>
      {error && (
        <aside className="island-toast" role="alert">
          <span>{error}</span>
          <button aria-label="关闭提示" title="关闭提示" onClick={() => setError("")}>
            <X size={20} />
          </button>
        </aside>
      )}
      {warning && (
        <div className="modal-backdrop">
          <section
            className="island-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="warning-title"
          >
            <h2 id="warning-title">当前配比提示</h2>
            {warning.hits.map((hit) => (
              <p key={hit.ruleId}>{hit.reason}</p>
            ))}
            <button autoFocus onClick={() => setWarning(null)}>
              返回调整
            </button>
            <button
              className="primary"
              onClick={() => {
                const w = warning;
                setWarning(null);
                run(() =>
                  execute(w.action, {
                    ...w.body,
                    acknowledgedWarningIds: w.hits.map((hit) => hit.ruleId),
                  }),
                );
              }}
            >
              已阅读，继续
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
export interface ScreenProps {
  attributeAttempts?: Set<string>;
  session: VirtualSession;
  execute: Execute;
  /** undefined: no conflict; null: conflict snapshot could not be fetched. */
  conflictSession?: VirtualSession | null;
  onRefreshConflict?: () => Promise<VirtualSession>;
  /** Atomically receive the chosen snapshot before any explicit retry. */
  onAdoptServer?: (latest: VirtualSession) => void;
  busy: boolean;
  run: (operation: () => Promise<unknown>) => Promise<void>;
}
