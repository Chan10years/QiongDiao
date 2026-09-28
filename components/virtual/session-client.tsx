"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { FLOW_VERSION, type VirtualSession } from "@/src/domain/virtual/model";
import { IslandHome } from "./home";
import { Scene } from "./scene";
import { Capture, Confirm, Selection } from "./capture-confirm";
import { Workbench } from "./workbench";
import { ResultView, TasteView } from "./result-taste";
import { VirtualAiConfigSchema, type VirtualAiConfig } from "@/src/domain/virtual/ai-config";
const AI_CONFIG_STORAGE_KEY = "virtual-ai-config";
const aiActions = new Set([
  "recognition",
  "estimate-attributes",
  "mix-proposals",
  "taste-proposals",
]);
export type Execute = (action: string, body?: Record<string, unknown>) => Promise<VirtualSession>;
export class ClientError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: { ruleId: string; reason: string }[],
  ) {
    super(message);
  }
}
export function VirtualSessionClient({ id }: { id?: string }) {
  const [entered, setEntered] = useState(Boolean(id));
  const startRequest = useRef<string | null>(null);
  const starting = useRef(false);
  const [session, setSession] = useState<VirtualSession | null>(null);
  const current = useRef<VirtualSession | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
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
  const refresh = useCallback(async () => {
    const response = await fetch(`/api/virtual/sessions/${current.current?.id ?? id}`, {
      cache: "no-store",
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error.message);
    return receive(body.data);
  }, [id, receive]);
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
      const expectedVersion = current.current!.version;
      const key = JSON.stringify({ action, expectedVersion, payload });
      const requestId = pending.current.get(key) ?? crypto.randomUUID();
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
        if (["VERSION_CONFLICT", "PROPOSAL_STALE"].includes(body.error.code)) await refresh();
        throw new ClientError(body.error.message, body.error.code, body.error.details);
      }
      pending.current.delete(key);
      // The result view reads this on mount, so record accepted V2+ playback before publishing it.
      if (action === "accept-taste" && body.data.state === "RESULT" && body.data.result)
        sessionStorage.setItem(`animate:${body.data.id}`, body.data.result.id);
      return receive(body.data);
    },
    [aiConfig, receive, refresh],
  );
  const run = async (operation: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await operation();
    } catch (error) {
      setError(error instanceof Error ? error.message : "网络中断，请重试。");
    } finally {
      setBusy(false);
    }
  };
  async function start() {
    if (starting.current || busy) return;
    setEntered(true);
    if (session) return;
    starting.current = true;
    await run(async () => {
      try {
        startRequest.current ??= crypto.randomUUID();
        const response = await fetch("/api/virtual/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: startRequest.current, flowVersion: FLOW_VERSION }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error.message);
        receive(body.data);
      } catch (error) {
        setEntered(false);
        throw error;
      } finally {
        starting.current = false;
      }
    });
  }
  if (!session && id)
    return (
      <Scene title="海南风味">
        <div className="empty-state" role="status">
          {error || "正在载入调饮台"}
          {error && <button onClick={() => run(refresh)}>重试</button>}
        </div>
      </Scene>
    );
  const props = { session: session!, execute, busy, run };
  return (
    <>
      {(!session || session.state === "SCAN") && (
        <IslandHome
          capture={entered}
          hasPhoto={Boolean(session?.imageId)}
          busy={busy || Boolean(session && session.state !== "SCAN")}
          onStart={start}
          onBack={() => {
            setEntered(false);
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
      {(session?.state === "TASTE_FEEDBACK" || session?.state === "TASTE_PROPOSAL") && (
        <TasteView {...props} />
      )}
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
    </>
  );
}
export interface ScreenProps {
  session: VirtualSession;
  execute: Execute;
  busy: boolean;
  run: (operation: () => Promise<unknown>) => Promise<void>;
}
