"use client";
import {
  useEffect,
  useRef,
  useState,
  type RefObject,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import { clampFilm, type PandanChapter } from "./pandan-story";

export function usePandanFilm(
  chapter: PandanChapter,
  svg: RefObject<SVGSVGElement | null>,
  onDone: () => Promise<void>,
) {
  const [elapsed, setElapsed] = useState(0);
  const [input, setInput] = useState(0);
  const [playing, setPlaying] = useState(chapter.gesture === "film");
  const [holding, setHolding] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState(0);
  const [stir, setStir] = useState(0);
  const stirTarget = useRef(0);
  const stirPosition = useRef(0);
  const hoverPoint = useRef<{ x: number; y: number } | null>(null);
  const rest = chapter.kind === "harvest" ? { x: 285, y: 1440 } : { x: 660, y: 1255 };
  const [position, setPosition] = useState(rest);
  const positionRef = useRef(rest);
  const [from, setFrom] = useState(rest);
  const timer = useRef(0);
  const amount = useRef(0);
  const done = useRef(false);
  const callback = useRef(onDone);
  const drag = useRef<{
    pointer: number;
    last: { x: number; y: number };
    start: { x: number; y: number };
    origin: { x: number; y: number };
  } | null>(null);
  const ready = elapsed >= chapter.lead && !playing;
  const complete =
    elapsed >= chapter.lead + chapter.duration && (chapter.kind !== "harvest" || picked >= 3);
  const leading = elapsed < chapter.lead;
  useEffect(() => {
    callback.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (paused || complete || (!leading && !playing)) return;
    let frame = 0,
      previous = performance.now();
    function tick(now: number) {
      const delta = Math.max(0, Math.min(50, now - previous));
      previous = now;
      if (!document.hidden) {
        timer.current = Math.min(chapter.lead + chapter.duration, timer.current + delta);
        if (!playing) timer.current = Math.min(chapter.lead, timer.current);
        setElapsed(timer.current);
        if (chapter.kind === "harvest" && timer.current >= chapter.duration) {
          if (picked < 2) {
            setPicked(picked + 1);
            timer.current = 0;
            setElapsed(0);
            setPlaying(false);
            const reset = { x: 285, y: 1440 };
            positionRef.current = reset;
            setPosition(reset);
          } else setPicked(3);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, complete, playing, chapter.lead, chapter.duration, chapter.kind, leading, picked]);
  useEffect(() => {
    if (chapter.kind !== "combine" || paused) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.max(0, Math.min(50, now - previous));
      previous = now;
      stirPosition.current +=
        (stirTarget.current - stirPosition.current) * (1 - Math.exp(-delta / 220));
      setStir(stirPosition.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [chapter.kind, paused]);
  async function save() {
    setError("");
    setBusy(true);
    try {
      await callback.current();
    } catch (e) {
      setError(e instanceof Error ? e.message : "进度暂时没有保存，请重试。");
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!complete || done.current) return;
    const task = setTimeout(() => {
      // A cancelled end-frame delay must not mark the checkpoint as already saved.
      if (done.current) return;
      done.current = true;
      void save();
    }, 350);
    return () => clearTimeout(task);
  }, [complete]);
  function point(e: PointerEvent<SVGGElement>) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return rest;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, y: p.y };
  }
  function start() {
    if (!ready || done.current) return;
    setFrom(positionRef.current);
    setPlaying(true);
    setHolding(false);
  }
  function rub(distance: number) {
    amount.current = clampFilm(amount.current + Math.min(85, distance) / 650);
    setInput(amount.current);
    if (amount.current >= 1) start();
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (!ready || done.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    drag.current = { pointer: e.pointerId, start: p, last: p, origin: positionRef.current };
    setHolding(true);
  }
  function move(e: PointerEvent<SVGGElement>) {
    if (chapter.kind === "combine" && ready && e.pointerType === "mouse") {
      const p = point(e);
      stirTarget.current = Math.max(-70, Math.min(70, p.x - 455));
      if (hoverPoint.current) rub(Math.abs(p.x - hoverPoint.current.x));
      hoverPoint.current = p;
      return;
    }
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId || !ready) return;
    const p = point(e);
    if (chapter.gesture === "drag") {
      const next = { x: d.origin.x + p.x - d.start.x, y: d.origin.y + p.y - d.start.y };
      positionRef.current = next;
      setPosition(next);
    } else if (chapter.gesture === "rub") {
      if (chapter.kind === "combine") stirTarget.current = Math.max(-70, Math.min(70, p.x - 455));
      rub(
        chapter.kind === "combine"
          ? Math.abs(p.x - d.last.x)
          : Math.hypot(p.x - d.last.x, p.y - d.last.y),
      );
    }
    d.last = p;
  }
  function release(e: PointerEvent<SVGGElement>) {
    if (!drag.current || drag.current.pointer !== e.pointerId) return;
    const p = point(e);
    if (chapter.gesture === "tap") start();
    if (chapter.gesture === "drag") {
      const center = chapter.kind === "harvest" ? { x: 620, y: 1390 } : { x: 380, y: 1270 };
      const over = (v: { x: number; y: number }) =>
        ((v.x - center.x) / 190) ** 2 + ((v.y - center.y) / 175) ** 2 <= 1;
      if (over(p) || over(positionRef.current)) start();
      else {
        positionRef.current = rest;
        setPosition(rest);
      }
    }
    drag.current = null;
    setHolding(false);
  }
  function cancel() {
    drag.current = null;
    setHolding(false);
    positionRef.current = rest;
    setPosition(rest);
  }
  function key(e: KeyboardEvent<SVGGElement>) {
    if (!["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    if (!ready || e.repeat) return;
    if (chapter.gesture === "rub") rub(85);
    else start();
  }
  return {
    elapsed,
    input,
    playing,
    ready,
    holding,
    position,
    from,
    complete,
    paused,
    error,
    busy,
    picked,
    stir,
    pause: () => setPaused((v) => !v),
    retry: save,
    bind: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerEnter: (e: PointerEvent<SVGGElement>) => {
        hoverPoint.current = point(e);
      },
      onPointerLeave: () => {
        hoverPoint.current = null;
      },
      onPointerUp: release,
      onPointerCancel: cancel,
      onLostPointerCapture: () => {
        if (drag.current) cancel();
      },
      onKeyDown: key,
    },
  };
}
export type PandanFilm = ReturnType<typeof usePandanFilm>;
