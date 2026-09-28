"use client";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  Camera,
  ImagePlus,
  Plus,
  Pencil,
  RotateCcw,
  ArrowRight,
  X,
  Check,
  Leaf,
} from "lucide-react";
import type { Drink, VirtualSession } from "@/src/domain/virtual/model";
import { Scene } from "./scene";
import type { ScreenProps } from "./session-client";

export function Capture({
  session,
  execute,
  busy,
  run,
  receive,
}: ScreenProps & { receive: (s: VirtualSession) => VirtualSession }) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState("");
  const uploadRequest = useRef<{ file: File; requestId: string; version: number } | null>(null);
  async function upload(file?: File) {
    if (!file) return;
    setPhase("正在上传");
    const request =
      uploadRequest.current?.file === file
        ? uploadRequest.current
        : { file, requestId: crypto.randomUUID(), version: session.version };
    uploadRequest.current = request;
    const form = new FormData();
    form.set("file", file);
    form.set("requestId", request.requestId);
    form.set("expectedVersion", String(request.version));
    const response = await fetch(`/api/virtual/sessions/${session.id}/images`, {
      method: "POST",
      body: form,
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error.message);
    receive(body.data);
    setPhase("正在识别");
    await execute("recognition", { imageId: body.data.imageId });
  }
  return (
    <>
      <div className={["entry-photo", session.imageId && "has-image"].filter(Boolean).join(" ")}>
        {session.imageId ? (
          <Image
            src={`/api/virtual/sessions/${session.id}/images?id=${session.imageId}`}
            alt="你上传的饮品照片"
            fill
            unoptimized
          />
        ) : null}
        {busy && (
          <div className="capture-loading" role="status">
            {phase || "正在处理"}
          </div>
        )}
      </div>
      <input
        ref={camera}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        aria-label="拍摄饮品照片"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          run(() => upload(file));
        }}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="选择饮品照片"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          run(() => upload(file));
        }}
      />
      <div className="island-actions entry-capture-actions">
        <button className="primary" disabled={busy} onClick={() => camera.current?.click()}>
          <Camera />
          拍一张
        </button>
        <button disabled={busy} onClick={() => gallery.current?.click()}>
          <ImagePlus />
          {session.imageId ? "更换照片" : "从相册选"}
        </button>
        {session.imageId && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                setPhase("正在识别");
                await execute("recognition", { imageId: session.imageId });
              })
            }
          >
            <RotateCcw />
            重新识别
          </button>
        )}
        <button
          className="text-button"
          disabled={busy}
          onClick={() => run(() => execute("manual"))}
        >
          手动补充饮品
        </button>
      </div>
    </>
  );
}

type Editable = Pick<Drink, "id" | "name" | "liquid" | "alcohol" | "abv"> & { energy?: boolean };
function DrinkEditor({
  initial,
  onSave,
  onRemove,
  onClose,
  busy,
}: {
  initial: Editable | null;
  onSave: (item: Editable) => void;
  onRemove: () => void;
  onClose: () => void;
  busy: boolean;
}) {
  const [item, setItem] = useState<Editable>(
    initial ?? { id: "", name: "", liquid: null, alcohol: null, abv: null, energy: false },
  );
  return createPortal(
    <div className="modal-backdrop">
      <form
        className="island-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-title"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(item);
        }}
      >
        <header>
          <h2 id="edit-title">{initial ? "修改饮品" : "补充饮品"}</h2>
          <button type="button" className="icon-button" aria-label="关闭编辑" onClick={onClose}>
            <X />
          </button>
        </header>
        <label>
          饮品名称
          <input
            autoFocus
            value={item.name}
            maxLength={120}
            required
            onChange={(e) =>
              setItem({
                ...item,
                name: e.target.value,
                ...(initial && e.target.value !== initial.name
                  ? { liquid: null, alcohol: null, abv: null }
                  : {}),
              })
            }
          />
        </label>
        <fieldset>
          <legend>这是可直接饮用的液体吗？</legend>
          <div className="segmented">
            {[
              [true, "是"],
              [false, "不是"],
            ].map(([value, label]) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={item.liquid === value}
                onClick={() => setItem({ ...item, liquid: value as boolean })}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>这瓶含酒精吗？</legend>
          <div className="segmented">
            {[
              [false, "不含酒精"],
              [true, "含酒精"],
            ].map(([value, label]) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={item.alcohol === value}
                onClick={() =>
                  setItem({ ...item, alcohol: value as boolean, abv: value ? null : 0 })
                }
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        {item.alcohol && (
          <label>
            瓶身酒精度（%）
            <input
              type="number"
              min="0.1"
              max="100"
              step="0.1"
              required
              value={item.abv ?? ""}
              onChange={(e) =>
                setItem({ ...item, abv: e.target.value === "" ? null : Number(e.target.value) })
              }
            />
          </label>
        )}
        {!initial && (
          <label className="check-line">
            <input
              type="checkbox"
              checked={item.energy}
              onChange={(e) => setItem({ ...item, energy: e.target.checked })}
            />
            这是能量饮料
          </label>
        )}
        <button
          className="primary"
          disabled={
            busy ||
            !item.name.trim() ||
            item.liquid === null ||
            item.alcohol === null ||
            (item.alcohol && !item.abv)
          }
        >
          保存饮品
        </button>
        {initial && (
          <button type="button" onClick={onRemove}>
            先不用这瓶
          </button>
        )}
      </form>
    </div>,
    document.body,
  );
}
export function Confirm({ session, execute, busy, run }: ScreenProps) {
  const [items, setItems] = useState(session.candidates);
  const [editor, setEditor] = useState<Drink | "new" | null>(null);
  const [answers, setAnswers] = useState<Record<string, Editable>>({});
  const continueFlow = () =>
    execute("ingredients", {
      snapshotId: session.snapshotId,
      retainedItemIds: items.map((item) => item.id),
      edits: items
        .filter(
          (item) =>
            item.name !== session.candidates.find((original) => original.id === item.id)?.name,
        )
        .map(({ id, name }) => ({ id, name })),
      answers: Object.values(answers)
        .filter((item) => items.some((entry) => entry.id === item.id))
        .map(({ id, liquid, alcohol, abv }) => ({
          id,
          ...(liquid !== null ? { liquid } : {}),
          ...(alcohol !== null ? { alcohol } : {}),
          ...(abv !== null ? { abv } : {}),
        })),
    });
  function save(item: Editable) {
    if (editor === "new") {
      run(async () => {
        const updated = await execute("add-drink", {
          name: item.name,
          liquid: item.liquid,
          alcohol: item.alcohol,
          abv: item.abv,
          energy: item.energy,
        });
        setItems((list) => [
          ...list,
          ...updated.candidates.filter(
            (entry) => !session.candidates.some((old) => old.id === entry.id),
          ),
        ]);
        setEditor(null);
      });
    } else {
      setItems((list) =>
        list.map((drink) => (drink.id === item.id ? { ...drink, ...item } : drink)),
      );
      setAnswers({ ...answers, [item.id]: item });
      setEditor(null);
    }
  }
  return (
    <Scene
      title="是这些饮品吗？"
      className="confirm-page"
      onBack={() => run(() => execute("navigate", { target: "SCAN" }))}
    >
      <div className="confirm-panel">
        <div className="section-heading">
          <h2>共 {items.length} 项饮品</h2>
        </div>
        <div className="drink-list" aria-label="待确认饮品">
          {items.length === 0 && (
            <div className="empty-state">
              <p>还没有饮品</p>
              <button onClick={() => setEditor("new")}>
                <Plus />
                补充饮品
              </button>
            </div>
          )}
          {items.map((item, index) => (
            <div className="confirm-row" key={item.id}>
              <span className="row-number">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <strong>{item.name}</strong>
                {(item.liquid !== true || item.alcohol === null || item.abv === null) && (
                  <button className="question-button" onClick={() => setEditor(item)}>
                    补充必要信息
                  </button>
                )}
                {item.alcohol === true && item.abv !== null && <small>酒精度 {item.abv}%</small>}
              </div>
              <button
                className="icon-button"
                aria-label={`编辑${item.name}`}
                title="编辑饮品"
                onClick={() => setEditor(item)}
              >
                <Pencil size={18} />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="inline-actions">
        <button disabled={busy} onClick={() => setEditor("new")}>
          <Plus />
          补充饮品
        </button>
        <button disabled={busy} onClick={() => run(() => execute("navigate", { target: "SCAN" }))}>
          <RotateCcw />
          {session.imageId ? "更换照片" : "重拍"}
        </button>
      </div>
      <div className="island-actions">
        <button
          className="primary"
          disabled={busy || items.length === 0}
          onClick={() => {
            const unresolved = items.find(
              (item) => item.liquid !== true || item.alcohol === null || item.abv === null,
            );
            if (unresolved) setEditor(unresolved);
            else run(continueFlow);
          }}
        >
          没问题，继续
          <ArrowRight />
        </button>
      </div>
      {editor && (
        <DrinkEditor
          initial={editor === "new" ? null : editor}
          busy={busy}
          onClose={() => setEditor(null)}
          onSave={save}
          onRemove={() => {
            if (editor !== "new") setItems(items.filter((item) => item.id !== editor.id));
            setEditor(null);
          }}
        />
      )}
    </Scene>
  );
}
export function Selection({ session, execute, busy, run }: ScreenProps) {
  const [selected, setSelected] = useState<string[]>(
    session.materials.filter((item) => item.source === "hainan_catalog").map((item) => item.id),
  );
  const choose = (ids: string[]) =>
    run(() =>
      execute("material-selection", {
        recommendationSetId: session.recommendationSetId,
        selectedCatalogIds: ids,
      }),
    );
  return (
    <Scene
      title="加一点，海南风味"
      className="selection-page"
      onBack={() => run(() => execute("navigate", { target: "CONFIRM" }))}
    >
      <p className="selected-summary">已确认 {session.confirmed.length} 项现场饮品</p>
      <div className="recommendation-grid">
        {session.recommendations.length === 0 ? (
          <div className="empty-state">
            <Leaf size={44} />
            <h2>暂无可用特色推荐</h2>
          </div>
        ) : (
          session.recommendations.map((drink) => (
            <button
              className="recommendation-card"
              key={drink.id}
              aria-pressed={selected.includes(drink.id)}
              onClick={() =>
                setSelected(
                  selected.includes(drink.id)
                    ? selected.filter((id) => id !== drink.id)
                    : [...selected, drink.id],
                )
              }
            >
              {drink.image ? (
                <Image src={drink.image} alt={drink.name} width={180} height={150} />
              ) : (
                <Leaf size={64} />
              )}
              <strong>{drink.name}</strong>
              <span>{drink.regionalDescription}</span>
              <small>虚拟加入</small>
              {selected.includes(drink.id) && <Check />}
            </button>
          ))
        )}
      </div>
      <div className="island-actions">
        {session.recommendations.length > 0 && (
          <button
            className="primary"
            disabled={busy || !selected.length}
            onClick={() => choose(selected)}
          >
            加入所选并继续
            <ArrowRight />
          </button>
        )}
        <button
          className={session.recommendations.length ? "" : "primary"}
          disabled={busy}
          onClick={() => choose([])}
        >
          仅使用我的饮品
          <ArrowRight />
        </button>
      </div>
    </Scene>
  );
}
