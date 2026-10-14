"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";

export type OriginAction = "harvest" | "roast" | "pour" | "peel" | "juice";
export type Point = { x: number; y: number };
export const ORIGIN_START: Record<OriginAction, Point> = {
  harvest: { x: 320, y: 1030 },
  roast: { x: 220, y: 1310 },
  pour: { x: 655, y: 1340 },
  peel: { x: 430, y: 1150 },
  juice: { x: 220, y: 1100 },
};
export const ORIGIN_TARGET: Record<OriginAction, Point> = {
  harvest: { x: 587, y: 1325 },
  roast: { x: 590, y: 930 },
  pour: { x: 468, y: 1190 },
  peel: { x: 610, y: 1150 },
  juice: { x: 600, y: 890 },
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export interface OriginGestureLayout {
  start: Point;
  target: Point;
  radius: Point;
  phaseDelay: number;
  completionDelay?: number;
  pour?: { spout: Point; surface: Point };
}

export function useOriginGesture(
  action: OriginAction,
  phases: number,
  completed: boolean,
  onComplete: () => Promise<void>,
  svg: RefObject<SVGSVGElement | null>,
  layout?: OriginGestureLayout,
) {
  const start = layout?.start ?? ORIGIN_START[action];
  const target = layout?.target ?? ORIGIN_TARGET[action];
  const [position, setPosition] = useState(start);
  const live = useRef(start);
  const drag = useRef<{ pointer: number; start: Point; origin: Point } | null>(null);
  const [holding, setHolding] = useState(false);
  const [detached, setDetached] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const acceptedRef = useRef(false);
  const [pouring, setPouring] = useState(false);
  const [water, setWater] = useState(completed ? 1 : 0);
  const [phase, setPhase] = useState(-1);
  const [hint, setHint] = useState("");
  const [retrying, setRetrying] = useState(false);
  const callback = useRef(onComplete);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  const busy = accepted || completed;

  function place(p: Point) {
    live.current = p;
    setPosition(p);
  }
  function accept() {
    if (acceptedRef.current || completed) return;
    acceptedRef.current = true;
    setAccepted(true);
    setPouring(false);
    setHolding(false);
    setHint("");
  }

  useEffect(() => {
    if (!accepted || completed) return;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 450 : 1250;
    // Leave enough time for the collected fruit and basket to exit before processing.
    const delay = layout ? (duration === 450 ? 150 : layout.phaseDelay) : 500;
    const timers = Array.from({ length: phases }, (_, i) =>
      window.setTimeout(() => setPhase(i), delay + i * duration),
    );
    // Submission belongs to this accepted gesture. A failed save remains on this scene.
    timers.push(
      window.setTimeout(
        () => {
          void callback.current();
        },
        layout?.completionDelay !== undefined
          ? duration === 450
            ? 300
            : layout.completionDelay
          : delay + 150 + phases * duration,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [accepted, completed, phases, layout]);

  useEffect(() => {
    if (!pouring || busy) return;
    let frame = 0;
    let previous = performance.now();
    function tick(now: number) {
      const delta = Math.min(now - previous, 60);
      previous = now;
      if (!document.hidden) setWater((v) => Math.min(1, v + delta / 3000));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pouring, busy]);
  useEffect(() => {
    if (water < 1 || acceptedRef.current || completed) return;
    // Commit outside the frame updater, avoiding duplicate side effects in React strict mode.
    const timer = window.setTimeout(() => {
      acceptedRef.current = true;
      setAccepted(true);
      setPouring(false);
      setHolding(false);
      if (action === "pour") {
        live.current = start;
        setPosition(start);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [water, completed, action, start]);

  function point(e: PointerEvent<SVGGElement>): Point {
    // All hit areas and sprite anchors use the same artboard, including responsive scaling.
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (busy || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { pointer: e.pointerId, start: point(e), origin: live.current };
    setHolding(true);
    setHint("");
  }
  function move(e: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId || busy) return;
    const p = point(e),
      dx = p.x - d.start.x,
      dy = p.y - d.start.y;
    if (action === "harvest" && !detached && Math.hypot(dx, dy) < 30) return;
    if (action === "harvest") setDetached(true);
    const next =
      action === "peel"
        ? { x: clamp(d.origin.x + dx, start.x, target.x + 20), y: start.y }
        : { x: clamp(d.origin.x + dx, 100, 750), y: clamp(d.origin.y + dy, 720, 1510) };
    place(next);
    if (action === "pour") {
      const offset = layout?.pour?.spout ?? { x: -154, y: -144 };
      const surface = layout?.pour?.surface ?? { x: 300, y: 1100 };
      const spout = { x: next.x + offset.x, y: next.y + offset.y };
      setPouring(
        Math.abs(spout.x - surface.x) < 58 && spout.y > surface.y - 125 && spout.y < surface.y - 15,
      );
    }
  }
  function release(cancelled = false, pointer?: number) {
    const d = drag.current;
    if (pointer !== undefined && d && d.pointer !== pointer) return;
    drag.current = null;
    setHolding(false);
    setPouring(false);
    if (!d || busy) return;
    if (action === "pour") {
      place(start);
      return;
    }
    const p = live.current,
      t = target;
    const inside =
      action === "peel"
        ? p.x >= target.x - 15
        : action === "harvest"
          ? ((p.x - t.x) / (layout?.radius.x ?? 200)) ** 2 +
              ((p.y - t.y) / (layout?.radius.y ?? 110)) ** 2 <
            1
          : Math.abs(p.x - t.x) < 125 && Math.abs(p.y - t.y) < 105;
    if (!cancelled && inside) {
      place(t);
      accept();
    } else {
      if (action !== "harvest") place(start);
      setHint(
        cancelled
          ? "操作已停下，可以继续"
          : action === "peel"
            ? "抓住右侧果壳，向外剥开"
            : "对准容器开口，再松手",
      );
    }
  }
  function key(e: KeyboardEvent<SVGGElement>) {
    if (busy || e.repeat || !["Enter", " "].includes(e.key)) return;
    e.preventDefault();
    if (action === "pour") {
      place(target);
      setHolding(true);
      setPouring(true);
    } else if (action === "harvest" && !detached) {
      setDetached(true);
      place(layout ? { x: start.x, y: start.y + 80 } : { x: 430, y: 1130 });
    } else {
      place(target);
      accept();
    }
  }
  function stopKey(e: KeyboardEvent<SVGGElement>) {
    if (action === "pour" && ["Enter", " "].includes(e.key)) {
      setHolding(false);
      setPouring(false);
      place(start);
    }
  }
  async function retry() {
    if (retrying) return;
    setRetrying(true);
    try {
      await callback.current();
    } finally {
      setRetrying(false);
    }
  }
  return {
    position,
    holding,
    detached,
    accepted,
    pouring,
    water,
    phase,
    hint,
    busy,
    retry,
    retrying,
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: (e: PointerEvent<SVGGElement>) => release(false, e.pointerId),
      onPointerCancel: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onLostPointerCapture: (e: PointerEvent<SVGGElement>) => {
        if (drag.current) release(true, e.pointerId);
      },
      onKeyDown: key,
      onKeyUp: stopKey,
      onBlur: () => {
        setPouring(false);
        setHolding(false);
        if (action === "pour") place(start);
      },
    },
  };
}
export type OriginGesture = ReturnType<typeof useOriginGesture>;
