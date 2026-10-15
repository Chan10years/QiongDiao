"use client";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { PANDAN_LAYOUT, PANDAN_PORTION_ML, pandanHit, type PandanPoint } from "./pandan-layout";

import { PANDAN_JUICE_MS } from "./pandan-layout";

export function usePandanGesture(
  index: number,
  svg: RefObject<SVGSVGElement | null>,
  onComplete: (signal: AbortSignal) => Promise<void>,
  initiallyComplete = false,
) {
  const [position, setPosition] = useState<PandanPoint>(PANDAN_LAYOUT[index].start);
  const [accepted, setAccepted] = useState(initiallyComplete);
  const [holding, setHolding] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [amounts, setAmounts] = useState<[number, number]>(initiallyComplete ? [120, 120] : [0, 0]);
  const [active, setActive] = useState<0 | 1>(0);
  const live = useRef<PandanPoint>(PANDAN_LAYOUT[index].start);
  const volume = useRef<[number, number]>([0, 0]);
  const liquid = useRef<0 | 1>(0);
  const finished = useRef(initiallyComplete);
  const restored = useRef(initiallyComplete);
  const flowing = useRef(false);
  const drag = useRef<{ id: number; point: PandanPoint; origin: PandanPoint } | null>(null);
  const callback = useRef(onComplete);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  const isPour = index === 2 || index === 6;
  const place = (point: PandanPoint) => {
    live.current = point;
    setPosition(point);
  };
  function stop() {
    flowing.current = false;
    setPouring(false);
  }
  function accept() {
    if (finished.current) return;
    finished.current = true;
    stop();
    drag.current = null;
    setHolding(false);
    setAccepted(true);
  }
  function cancel() {
    stop();
    drag.current = null;
    setHolding(false);
  }
  useEffect(() => {
    const interrupt = () => {
      flowing.current = false;
      drag.current = null;
      setPouring(false);
      setHolding(false);
    };
    const visibility = () => {
      if (document.hidden) interrupt();
    };
    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (!accepted || restored.current) return;
    const controller = new AbortController();
    // Let the harvest exit and juice animation finish before advancing the saved scene.
    const timer = window.setTimeout(
      () => {
        void callback.current(controller.signal);
      },
      index === 1 || index === 5 ? PANDAN_JUICE_MS : index === 4 ? 4200 : index === 0 || index === 3 ? 1600 : index === 2 ? 1100 : 450,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [accepted, index]);
  useEffect(() => {
    if (!pouring) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      if (!flowing.current || document.hidden || finished.current) return;
      const delta = Math.min(now - previous, 60);
      previous = now;
      const part = liquid.current;
      const next: [number, number] = [...volume.current];
      next[part] = Math.min(PANDAN_PORTION_ML, next[part] + delta * 0.045);
      volume.current = next;
      setAmounts(next);
      if (next[part] === PANDAN_PORTION_ML) {
        flowing.current = false;
        setPouring(false);
        drag.current = null;
        setHolding(false);
        if (index === 6 && part === 0) {
          // The second liquid requires a fresh gesture; a held pointer cannot pour both.
          liquid.current = 1;
          setActive(1);
          live.current = PANDAN_LAYOUT[index].start;
          setPosition(PANDAN_LAYOUT[index].start);
        } else {
          finished.current = true;
          setAccepted(true);
        }
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pouring, index]);
  function point(event: PointerEvent<SVGGElement>) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }
  function down(event: PointerEvent<SVGGElement>) {
    if (finished.current || drag.current || !event.isPrimary || event.button !== 0) return;
    const p = point(event);
    if (!p) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, point: p, origin: live.current };
    setHolding(true);
  }
  function move(event: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId || finished.current || index === 4) return;
    const p = point(event);
    if (!p) return;
    const next = {
      x: Math.max(85, Math.min(780, d.origin.x + p.x - d.point.x)),
      y: Math.max(750, Math.min(1530, d.origin.y + p.y - d.point.y)),
    };
    place(next);
    if (isPour) {
      flowing.current = pandanHit(next, index);
      setPouring(flowing.current);
    }
  }
  function up(event: PointerEvent<SVGGElement>) {
    if (drag.current?.id !== event.pointerId) return;
    const valid = index === 4 || pandanHit(live.current, index);
    cancel();
    if (!isPour && valid) accept();
  }
  function keyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Escape") {
      cancel();
      return;
    }
    if (!["Enter", " "].includes(event.key) || event.repeat || finished.current) return;
    event.preventDefault();
    place(PANDAN_LAYOUT[index].target);
    if (isPour) {
      flowing.current = true;
      setPouring(true);
      setHolding(true);
    } else accept();
  }
  function keyUp(event: KeyboardEvent<SVGGElement>) {
    if (["Enter", " "].includes(event.key)) {
      event.preventDefault();
      cancel();
    }
  }
  return {
    position,
    accepted,
    holding,
    pouring,
    amounts,
    active,
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: cancel,
      onLostPointerCapture: cancel,
      onKeyDown: keyDown,
      onKeyUp: keyUp,
      onBlur: cancel,
    },
  };
}
export type PandanGesture = ReturnType<typeof usePandanGesture>;
