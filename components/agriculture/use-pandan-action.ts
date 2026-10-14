"use client";
import {
  useEffect,
  useCallback,
  useRef,
  useState,
  type RefObject,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import type { PandanStep } from "@/src/domain/agriculture/pandan-flow";
import { PANDAN_CUT_PIVOT, PANDAN_CUT_STROKES } from "./pandan-cut-scene";
import {
  ICE_WATER_REST,
  ICE_WATER_POUR,
  iceWaterAligned,
  iceWaterTilt,
} from "./pandan-water-layout";
import {
  PANDAN_JUICE_REST,
  PANDAN_JUICE_POUR,
  PANDAN_JUICE_TILT,
  pandanJuiceOverPot,
} from "./pandan-juice-layout";
import {
  PANDAN_SERVING_REST,
  PANDAN_SERVING_POUR,
  pandanJugOverGlass,
} from "./pandan-serving-layout";
type Point = { x: number; y: number };
export function pandanActionLayout(id: string) {
  const layouts: Record<string, { start: Point; target: Point }> = {
    pick: { start: { x: 270, y: 1280 }, target: { x: 620, y: 1360 } },
    wash: { start: { x: 430, y: 1250 }, target: { x: 430, y: 1250 } },
    cut: { start: { x: 480, y: 1190 }, target: { x: 480, y: 1190 } },
    load: { start: { x: 230, y: 1260 }, target: { x: 450, y: 790 } },
    water: { start: ICE_WATER_REST, target: ICE_WATER_POUR },
    blend: { start: { x: 580, y: 1255 }, target: { x: 580, y: 1255 } },
    filter: { start: { x: 430, y: 1030 }, target: { x: 430, y: 1030 } },
    pierce: { start: { x: 435, y: 1160 }, target: { x: 435, y: 1160 } },
    drain: { start: { x: 385, y: 1200 }, target: { x: 570, y: 1070 } },
    crack: { start: { x: 520, y: 1080 }, target: { x: 520, y: 1080 } },
    flesh: { start: { x: 460, y: 1200 }, target: { x: 460, y: 1200 } },
    trim: { start: { x: 450, y: 1190 }, target: { x: 450, y: 1190 } },
    juice: { start: PANDAN_JUICE_REST, target: PANDAN_JUICE_POUR },
    sugar: { start: { x: 210, y: 1220 }, target: { x: 520, y: 1100 } },
    salt: { start: { x: 210, y: 1220 }, target: { x: 520, y: 1100 } },
    stir: { start: { x: 535, y: 1278 }, target: { x: 535, y: 1278 } },
    cool: { start: { x: 600, y: 1441 }, target: { x: 600, y: 1441 } },
    refilter: { start: { x: 430, y: 1030 }, target: { x: 430, y: 1030 } },
    chill: { start: { x: 245, y: 1250 }, target: { x: 620, y: 1120 } },
    serve: { start: PANDAN_SERVING_REST, target: PANDAN_SERVING_POUR },
  };
  return layouts[id];
}
export function usePandanAction(
  step: PandanStep,
  svg: RefObject<SVGSVGElement | null>,
  onDone: () => Promise<void>,
) {
  const scissors = step.action === "剪短斑斓叶";
  const pouringJug = step.id === "juice" || step.id === "serve";
  const layout = scissors
    ? { start: PANDAN_CUT_PIVOT, target: PANDAN_CUT_PIVOT }
    : pandanActionLayout(step.id);
  const [position, setPosition] = useState(layout.start);
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [flowing, setFlowing] = useState(false);
  const [waterTilt, setWaterTilt] = useState(0);
  const [pourTilt, setPourTilt] = useState(0);
  const jugTransfer = useRef<{ from: Point; target: Point; started: number } | null>(null);
  const waterAngle = useRef(0);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const [snipping, setSnipping] = useState(false);
  const snipLock = useRef(false);
  const snipTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finished = progress >= 1;
  const amount = useRef(0);
  const lock = useRef(false);
  const mounted = useRef(true);
  const callback = useRef(onDone);
  const drag = useRef<{
    pointer: number;
    last: Point;
    origin: Point;
    from: Point;
    snipped?: boolean;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    callback.current = onDone;
  }, [onDone]);
  useEffect(() => {
    mounted.current = true;
    const cuttingTimers = snipTimers.current;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
      cuttingTimers.forEach(clearTimeout);
    };
  }, []);
  const add = useCallback(
    (n: number) => {
      if (lock.current) return;
      const next = amount.current + n;
      amount.current = next >= 1 - 1e-6 ? 1 : next;
      setProgress(amount.current);
      if (amount.current === 1 && step.id === "water") {
        setFlowing(false);
        setHolding(false);
        setPosition({ x: layout.start.x, y: layout.start.y });
      }
    },
    [step.id, layout.start.x, layout.start.y],
  );
  function snip() {
    if (lock.current || snipLock.current) return;
    snipLock.current = true;
    setSnipping(true);
    // Material separates only when the two cutting edges have met, then feeds forward.
    snipTimers.current.push(
      setTimeout(() => {
        if (mounted.current) add(1 / PANDAN_CUT_STROKES);
      }, 220),
    );
    snipTimers.current.push(
      setTimeout(() => {
        if (mounted.current) setSnipping(false);
      }, 460),
    );
    snipTimers.current.push(
      setTimeout(() => {
        snipLock.current = false;
      }, 720),
    );
  }
  async function save() {
    setError("");
    setBusy(true);
    try {
      await callback.current();
    } catch (e) {
      if (mounted.current) {
        setBusy(false);
        setLeaving(false);
        setError(e instanceof Error ? e.message : "保存未完成，请重试。");
      }
    }
  }
  useEffect(() => {
    if (progress < 1 || lock.current) return;
    lock.current = true;
    // Finish the material's landing, filtering or cooling before removing its tools.
    const delay = step.id === "chill" ? 5200 : step.id === "cool" ? 2000 : 1100;
    timer.current = setTimeout(() => {
      setLeaving(true);
      void save();
    }, delay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // Completion belongs to this gesture, never to a changing parent callback.
  }, [progress, step.id]);
  useEffect(() => {
    if (!flowing || finished) return;
    let frame = 0,
      previous = performance.now();
    function tick(now: number) {
      const elapsed = Math.min(50, now - previous);
      previous = now;
      const transfer = jugTransfer.current;
      if (transfer) {
        const fraction = Math.min(1, (now - transfer.started) / 500);
        const ease = fraction * fraction * (3 - 2 * fraction);
        setPosition({
          x: transfer.from.x + (transfer.target.x - transfer.from.x) * ease,
          y: transfer.from.y + (transfer.target.y - transfer.from.y) * ease,
        });
        setPourTilt(PANDAN_JUICE_TILT * ease);
        if (fraction === 1) jugTransfer.current = null;
        frame = requestAnimationFrame(tick);
        return;
      }
      if (!document.hidden && (step.id !== "water" || Math.abs(waterAngle.current) >= 15))
        add(elapsed / (step.id === "blend" ? 4000 : 3000));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [flowing, finished, step.id, add]);
  useEffect(() => {
    if (step.id !== "water") return;
    let frame = 0,
      previous = performance.now();
    function tilt(now: number) {
      const delta = Math.min(now - previous, 50);
      previous = now;
      const target = flowing && !finished ? iceWaterTilt(amount.current) : 0;
      const next = waterAngle.current + (target - waterAngle.current) * (1 - Math.exp(-delta / 65));
      waterAngle.current = Math.abs(next - target) < 0.05 ? target : next;
      setWaterTilt(waterAngle.current);
      if (flowing || Math.abs(waterAngle.current - target) > 0.05)
        frame = requestAnimationFrame(tilt);
    }
    frame = requestAnimationFrame(tilt);
    return () => cancelAnimationFrame(frame);
  }, [flowing, finished, step.id]);
  function point(event: PointerEvent<SVGGElement>) {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return layout.start;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, y: p.y };
  }
  function down(event: PointerEvent<SVGGElement>) {
    if (lock.current || timer.current || (pouringJug && flowing)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    drag.current = { pointer: event.pointerId, last: p, from: p, origin: position };
    setHolding(true);
    if (step.mode === "hold" && step.id === "blend") setFlowing(true);
  }
  function move(event: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d || lock.current) return;
    const p = point(event);
    if (scissors) {
      // Scissors stay lined up with the leaf bundle; a squeeze moves their arms, not the whole tool.
      if (Math.abs(p.y - d.from.y) > 40 && !snipLock.current) {
        snip();
        d.snipped = true;
        d.from = p;
      }
    } else if (step.mode === "scrub") {
      const distance =
        step.id === "cut" || step.id === "trim"
          ? Math.abs(p.y - d.last.y)
          : Math.hypot(p.x - d.last.x, p.y - d.last.y);
      add(Math.min(70, distance) / 1050);
      setPosition({
        x: layout.start.x + Math.max(-70, Math.min(70, p.x - d.from.x)),
        y: layout.start.y + Math.max(-42, Math.min(42, p.y - d.from.y)),
      });
    } else if (step.mode === "drag" || step.id === "water") {
      const next = { x: d.origin.x + p.x - d.from.x, y: d.origin.y + p.y - d.from.y };
      setPosition(next);
      if (step.id === "water") setFlowing(iceWaterAligned(next, progress));
    }
    d.last = p;
  }
  function release(event: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d) return;
    if (step.mode === "drag" && !lock.current) {
      const p = point(event);
      const next = { x: d.origin.x + p.x - d.from.x, y: d.origin.y + p.y - d.from.y };
      const accepted =
        step.id === "juice"
          ? pandanJuiceOverPot(next)
          : step.id === "serve"
            ? pandanJugOverGlass(next)
            : Math.hypot(next.x - layout.target.x, next.y - layout.target.y) <
              (step.id === "load" ? 250 : 155);
      if (accepted) {
        if (pouringJug) {
          setPosition(next);
          jugTransfer.current = { from: next, target: layout.target, started: performance.now() };
        } else setPosition(layout.target);
        if (step.id === "pick") {
          add(1 / 3);
          timer.current = setTimeout(() => {
            timer.current = null;
            if (mounted.current) setPosition(layout.start);
          }, 550);
        } else {
          setFlowing(true);
        }
      } else setPosition(layout.start);
    } else if (step.mode === "tap" && !lock.current) {
      if (scissors) {
        if (!d.snipped) snip();
      } else add(step.id === "crack" || step.id === "pierce" ? 1 / 3 : 1);
    }
    setHolding(false);
    if (step.mode === "hold") setFlowing(false);
    if (step.id === "water") setPosition(layout.start);
    drag.current = null;
    if (step.mode === "scrub") setPosition(layout.start);
  }
  function cancel() {
    drag.current = null;
    setHolding(false);
    setFlowing(false);
    jugTransfer.current = null;
    setPourTilt(0);
    setPosition(layout.start);
    if (scissors) {
      snipTimers.current.forEach(clearTimeout);
      snipLock.current = false;
      setSnipping(false);
    }
  }
  function keyDown(event: KeyboardEvent<SVGGElement>) {
    if (!["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key))
      return;
    event.preventDefault();
    if (lock.current || event.repeat || (pouringJug && flowing)) return;
    if (scissors) {
      snip();
      return;
    }
    if (step.mode === "hold") {
      if (event.key !== "Enter" && event.key !== " ") return;
      setPosition(layout.target);
      setHolding(true);
      setFlowing(true);
    } else if (step.mode === "drag" && step.id !== "pick") {
      if (pouringJug)
        jugTransfer.current = { from: position, target: layout.target, started: performance.now() };
      else setPosition(layout.target);
      setFlowing(true);
    } else {
      add(step.mode === "scrub" ? 0.17 : step.id === "cool" ? 1 : 1 / 3);
    }
  }
  function keyUp(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      setHolding(false);
      if (step.mode === "hold") setFlowing(false);
      if (step.id === "water") setPosition(layout.start);
    }
  }
  return {
    position,
    progress,
    holding,
    flowing: flowing && progress < 1,
    busy,
    leaving,
    error,
    snipping,
    waterTilt,
    pourTilt,
    retry: save,
    bind: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: release,
      onPointerCancel: cancel,
      onLostPointerCapture: () => {
        if (drag.current) cancel();
      },
      onKeyDown: keyDown,
      onKeyUp: keyUp,
      onBlur: () => {
        if (step.mode === "hold") cancel();
      },
    },
  };
}
export type PandanAction = ReturnType<typeof usePandanAction>;
