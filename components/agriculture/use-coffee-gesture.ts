"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import {
  COFFEE_LAYOUT,
  COFFEE_TIMELINES,
  coffeeCanPour,
  coffeeDropInside,
  coffeeStart,
  type CoffeePoint,
  type CoffeeSceneIndex,
} from "./coffee-layout";

export function useCoffeeGesture(
  index: CoffeeSceneIndex,
  completed: boolean,
  onComplete: () => Promise<void>,
  svg: RefObject<SVGSVGElement | null>,
) {
  const [position, setPosition] = useState<CoffeePoint>(() => coffeeStart(index));
  const [holding, setHolding] = useState(false);
  const [detached, setDetached] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [water, setWater] = useState(completed ? 1 : 0);
  const [phase, setPhase] = useState(-1);
  const [retrying, setRetrying] = useState(false);
  const [hint, setHint] = useState("");
  const live = useRef(position);
  const amount = useRef(water);
  const committed = useRef(false);
  const retryLock = useRef(false);
  const drag = useRef<{
    pointer: number;
    start: CoffeePoint;
    origin: CoffeePoint;
    moved: boolean;
  } | null>(null);
  const clickBlocked = useRef(false);
  const callback = useRef(onComplete);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  const busy = accepted || completed;

  function place(next: CoffeePoint) {
    live.current = next;
    setPosition(next);
  }
  function accept() {
    if (committed.current || completed) return;
    committed.current = true;
    setAccepted(true);
    setPhase(0);
    setHolding(false);
    setPouring(false);
    setHint("");
  }

  useEffect(() => {
    if (!accepted || completed) return;
    const timeline = COFFEE_TIMELINES[index];
    const scale = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.08 : 1;
    let frame = 0,
      elapsed = 0,
      previous = performance.now(),
      submitted = false;
    const total = timeline.reduce((sum, p) => sum + p.ms, 0) * scale;
    function tick(now: number) {
      const delta = Math.min(now - previous, 60);
      previous = now;
      if (!document.hidden) elapsed += delta;
      let boundary = 0;
      const next = timeline.findIndex((p) => {
        boundary += p.ms * scale;
        return elapsed < boundary;
      });
      setPhase(next < 0 ? timeline.length - 1 : next);
      if (elapsed >= total) {
        // Exactly one save per accepted gesture. Failed saves stay here for explicit retry.
        if (!submitted) {
          submitted = true;
          void callback.current();
        }
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [accepted, completed, index]);

  useEffect(() => {
    if (!pouring || accepted || completed) return;
    let frame = 0,
      previous = performance.now();
    function tick(now: number) {
      const delta = Math.min(now - previous, 60);
      previous = now;
      if (!document.hidden) amount.current = Math.min(1, amount.current + delta / 3600);
      setWater(amount.current);
      if (amount.current >= 1) {
        committed.current = true;
        setAccepted(true);
        setPhase(0);
        setPouring(false);
        setHolding(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pouring, accepted, completed]);

  useEffect(() => {
    const stop = () => {
      drag.current = null;
      setHolding(false);
      setPouring(false);
      if (index === 2) {
        live.current = coffeeStart(index);
        setPosition(live.current);
      }
    };
    const visibility = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [index]);

  function point(e: PointerEvent<SVGGElement>) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, y: p.y };
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (busy || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    const p = point(e);
    if (!p) return;
    e.preventDefault();
    clickBlocked.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { pointer: e.pointerId, start: p, origin: live.current, moved: false };
    setHolding(true);
    setHint("");
  }
  function move(e: PointerEvent<SVGGElement>) {
    const d = drag.current,
      p = point(e);
    if (!d || !p || d.pointer !== e.pointerId || busy) return;
    const dx = p.x - d.start.x,
      dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) < (index === 0 && !detached ? 25 : 6)) return;
    d.moved = true;
    if (index === 0) setDetached(true);
    const next = {
      x: Math.max(70, Math.min(790, d.origin.x + dx)),
      y: Math.max(600, Math.min(1570, d.origin.y + dy)),
    };
    place(next);
    if (index === 2) setPouring(coffeeCanPour(next));
  }
  function release(cancelled = false, pointer?: number) {
    const d = drag.current;
    if (!d || (pointer !== undefined && d.pointer !== pointer)) return;
    clickBlocked.current = cancelled || d.moved;
    drag.current = null;
    setHolding(false);
    setPouring(false);
    if (busy) return;
    if (index === 2) {
      place(coffeeStart(index));
      return;
    }
    if (!cancelled && index === 1 && !d.moved) {
      accept();
    } else if (!cancelled && d.moved && coffeeDropInside(index, live.current)) {
      // Animate from the real release point; snapping here would jump before the handoff.
      accept();
    } else {
      if (index === 1) place(coffeeStart(index));
      setHint(cancelled ? "操作已停下，可以继续。" : "对准容器开口，再松手。");
    }
  }
  function key(e: KeyboardEvent<SVGGElement>) {
    if (busy || e.repeat || !["Enter", " "].includes(e.key)) return;
    e.preventDefault();
    setHint("");
    if (index === 2) {
      place(COFFEE_LAYOUT.pour.target);
      setHolding(true);
      setPouring(true);
    } else if (index === 0 && !detached) {
      setDetached(true);
      place({ x: 420, y: 1100 });
    } else {
      if (index === 0) place(COFFEE_LAYOUT.harvest.target);
      accept();
    }
  }
  function stopKey(e: KeyboardEvent<SVGGElement>) {
    if (index === 2 && ["Enter", " "].includes(e.key)) {
      setHolding(false);
      setPouring(false);
      place(coffeeStart(index));
    }
  }
  async function retry() {
    if (retryLock.current) return;
    retryLock.current = true;
    setRetrying(true);
    try {
      await callback.current();
    } finally {
      retryLock.current = false;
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
    busy,
    hint,
    retry,
    retrying,
    handlers: {
      onClick: () => {
        if (index === 1 && !clickBlocked.current) accept();
      },
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: (e: PointerEvent<SVGGElement>) => release(false, e.pointerId),
      onPointerCancel: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onLostPointerCapture: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onKeyDown: key,
      onKeyUp: stopKey,
      onBlur: () => {
        setPouring(false);
        setHolding(false);
        if (index === 2) place(coffeeStart(index));
      },
    },
  };
}
export type CoffeeGesture = ReturnType<typeof useCoffeeGesture>;
