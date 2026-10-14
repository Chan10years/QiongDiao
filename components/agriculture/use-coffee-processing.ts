"use client";

import {
  useEffect,
  useRef,
  useState,
  type RefObject,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import type { Point } from "./use-origin-gesture";

export type CoffeePhase =
  | "load-roaster"
  | "drop-beans"
  | "roasting"
  | "unload-roaster"
  | "emptying-roaster"
  | "cooling"
  | "load-grinder"
  | "fill-grinder"
  | "grinding"
  | "grounds";
export const COFFEE_TRAY_START = { x: 220, y: 1310 };
export const COFFEE_ROASTER_TARGET = { x: 590, y: 930 };
export const COFFEE_GRINDER_TARGET = { x: 580, y: 985 };
export const COFFEE_CRANK = { x: 580, y: 1100 };
const GRIND_DISTANCE = 1440;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const timedPhases: Partial<Record<CoffeePhase, { duration: number; next?: CoffeePhase }>> = {
  "drop-beans": { duration: 1600, next: "roasting" },
  roasting: { duration: 5200, next: "unload-roaster" },
  "emptying-roaster": { duration: 1200, next: "cooling" },
  cooling: { duration: 2200, next: "load-grinder" },
  "fill-grinder": { duration: 1600, next: "grinding" },
  grounds: { duration: 3500 },
};
export const coffeePhaseText: Record<CoffeePhase, { title: string; hint: string }> = {
  "load-roaster": { title: "生豆入炉", hint: "提起生豆盘，拖到烘焙机上方的进豆口" },
  "drop-beans": { title: "生豆入炉", hint: "生豆正沿进豆口落入滚筒" },
  roasting: { title: "炉内烘焙", hint: "滚筒翻动，青绿生豆逐渐烘焙成棕色" },
  "unload-roaster": { title: "手动取出熟豆", hint: "按住炉窗里的熟豆，打开出豆口并拖入左侧料盘" },
  "emptying-roaster": { title: "熟豆出炉", hint: "豆子落入料盘，炉内逐渐排空" },
  cooling: { title: "熟豆冷却", hint: "熟豆出炉，在料盘中散热冷却" },
  "load-grinder": { title: "熟豆入磨", hint: "提起熟豆盘，拖到研磨机顶部的豆仓" },
  "fill-grinder": { title: "熟豆入磨", hint: "熟豆进入豆仓，准备手摇研磨" },
  grinding: { title: "手摇研磨", hint: "按住木质摇杆左右来回滑动，咖啡粉会落入杯中" },
  grounds: { title: "咖啡粉已备好", hint: "研磨完成，接下来用热水冲泡" },
};
const coffeePhaseStory: Record<CoffeePhase, string> = {
  "load-roaster": "生豆还没有浓郁的香气。送进滚筒，让火候唤醒它。",
  "drop-beans": "豆子沿进豆口落进滚筒，一炉咖啡的香气从这里开始。",
  roasting: "豆子在滚筒里翻动，颜色慢慢加深，咖啡香也一点点散出来。",
  "unload-roaster": "熟豆已烘好，把它们收进竹盘，准备散热。",
  "emptying-roaster": "熟豆落进竹盘，热气轻轻升起。",
  cooling: "轻轻摊开熟豆，让热气散去，留下浓郁香气。",
  "load-grinder": "把冷却的豆子倒进豆仓，接下来磨出一杯咖啡的香气。",
  "fill-grinder": "豆仓已经装好，握住手柄就可以开始研磨了。",
  grinding: "摇动手柄，熟豆变成细粉，一点点落入杯中。",
  grounds: "新磨的咖啡粉已经备好，热水会带出它的风味。",
};

/** Processing stays inside the existing saved roast scene; only finished grounds advance it. */
export function useCoffeeProcessing(
  enabled: boolean,
  svg: RefObject<SVGSVGElement | null>,
  onComplete: () => Promise<void>,
) {
  const [phase, setPhase] = useState<CoffeePhase>("load-roaster");
  const phaseRef = useRef<CoffeePhase>(phase);
  const [position, setPosition] = useState<Point>(COFFEE_TRAY_START);
  const livePosition = useRef(position);
  const [holding, setHolding] = useState(false);
  const [moving, setMoving] = useState(false);
  const movementTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [hint, setHint] = useState("");
  const [roastProgress, setRoastProgress] = useState(0);
  const [unloadProgress, setUnloadProgress] = useState(0);
  const [grindProgress, setGrindProgress] = useState(0);
  const [handoffProgress, setHandoffProgress] = useState(0);
  const distance = useRef(0);
  const [crankAngle, setCrankAngle] = useState(-25);
  const crankLive = useRef(-25);
  const [retrying, setRetrying] = useState(false);
  const callback = useRef(onComplete);
  const drag = useRef<{
    pointer: number;
    start: Point;
    origin: Point;
    angle: number;
  } | null>(null);
  const submitted = useRef(false);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  useEffect(() => () => clearTimeout(movementTimer.current), []);

  function changePhase(next: CoffeePhase) {
    phaseRef.current = next;
    setPhase(next);
    setHint("");
    drag.current = null;
    setHolding(false);
    if (next === "load-grinder") {
      livePosition.current = COFFEE_TRAY_START;
      setPosition(COFFEE_TRAY_START);
    }
  }

  useEffect(() => {
    if (!enabled) return;
    const timing = timedPhases[phase];
    if (!timing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? Math.min(timing.duration, 450) : timing.duration;
    let elapsed = 0,
      previous = performance.now(),
      frame = 0;
    const tick = (now: number) => {
      const delta = Math.min(now - previous, 60);
      previous = now;
      if (!document.hidden) elapsed += delta;
      if (phase === "roasting") setRoastProgress(Math.min(1, elapsed / duration));
      if (phase === "emptying-roaster") setUnloadProgress(Math.min(1, elapsed / duration));
      if (phase === "grounds")
        setHandoffProgress(reduced ? 1 : clamp((elapsed - 1550) / 900, 0, 1));
      if (elapsed < duration) {
        frame = requestAnimationFrame(tick);
        return;
      }
      if (timing.next) {
        phaseRef.current = timing.next;
        setPhase(timing.next);
        if (timing.next === "unload-roaster") {
          livePosition.current = { x: 651, y: 1127 };
          setPosition(livePosition.current);
        }
        if (timing.next === "load-grinder") {
          livePosition.current = COFFEE_TRAY_START;
          setPosition(COFFEE_TRAY_START);
        }
      } else if (!submitted.current) {
        submitted.current = true;
        void callback.current();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, enabled]);

  function point(e: PointerEvent<SVGGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function canInteract() {
    return (
      enabled &&
      ["load-roaster", "unload-roaster", "load-grinder", "grinding"].includes(phaseRef.current)
    );
  }
  function addGrinding(travel: number) {
    if (travel <= 0) return;
    setMoving(true);
    clearTimeout(movementTimer.current);
    movementTimer.current = setTimeout(() => setMoving(false), 160);
    distance.current = Math.min(GRIND_DISTANCE, distance.current + travel);
    setGrindProgress(distance.current / GRIND_DISTANCE);
    if (distance.current >= GRIND_DISTANCE) changePhase("grounds");
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (!canInteract() || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    drag.current = {
      pointer: e.pointerId,
      start: p,
      origin: livePosition.current,
      angle: crankLive.current,
    };
    setHolding(true);
    setHint("");
  }
  function move(e: PointerEvent<SVGGElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId || !canInteract()) return;
    const p = point(e);
    if (phaseRef.current === "grinding") {
      // Only actual handle movement counts: holding still or dragging beyond its stops adds nothing.
      const next = clamp(d.angle + (p.x - d.start.x) * 0.55, -38, 38);
      const travel = Math.abs(next - crankLive.current) / 0.55;
      crankLive.current = next;
      setCrankAngle(next);
      addGrinding(travel);
    } else {
      const next = {
        x: clamp(d.origin.x + p.x - d.start.x, 100, 750),
        y: clamp(d.origin.y + p.y - d.start.y, 730, 1460),
      };
      livePosition.current = next;
      setPosition(next);
    }
  }
  function release(cancelled = false, pointer?: number) {
    const d = drag.current;
    if (!d || (pointer !== undefined && d.pointer !== pointer)) return;
    drag.current = null;
    setHolding(false);
    if (phaseRef.current === "grinding") return;
    if (!["load-roaster", "load-grinder", "unload-roaster"].includes(phaseRef.current)) return;
    const target =
      phaseRef.current === "unload-roaster"
        ? COFFEE_TRAY_START
        : phaseRef.current === "load-roaster"
          ? COFFEE_ROASTER_TARGET
          : COFFEE_GRINDER_TARGET;
    const p = livePosition.current;
    if (!cancelled && ((p.x - target.x) / 110) ** 2 + ((p.y - target.y) / 100) ** 2 < 1) {
      changePhase(
        phaseRef.current === "unload-roaster"
          ? "emptying-roaster"
          : phaseRef.current === "load-roaster"
            ? "drop-beans"
            : "fill-grinder",
      );
    } else {
      livePosition.current =
        phaseRef.current === "unload-roaster" ? { x: 651, y: 1127 } : COFFEE_TRAY_START;
      setPosition(livePosition.current);
      setHint(cancelled ? "操作已停下，可以继续" : "对准机器顶部的开口，再松手");
    }
  }
  function key(e: KeyboardEvent<SVGGElement>) {
    if (!canInteract() || e.repeat) return;
    if (phaseRef.current === "grinding") {
      if (!["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) return;
      e.preventDefault();
      const next =
        e.key === "ArrowLeft"
          ? -38
          : e.key === "ArrowRight"
            ? 38
            : crankLive.current > 0
              ? -38
              : 38;
      const travel = Math.abs(next - crankLive.current) / 0.55;
      crankLive.current = next;
      setCrankAngle(next);
      addGrinding(travel);
    } else if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      changePhase(
        phaseRef.current === "unload-roaster"
          ? "emptying-roaster"
          : phaseRef.current === "load-roaster"
            ? "drop-beans"
            : "fill-grinder",
      );
    }
  }
  async function retry() {
    if (retrying || phaseRef.current !== "grounds") return;
    setRetrying(true);
    try {
      await callback.current();
    } finally {
      setRetrying(false);
    }
  }
  return {
    phase,
    position,
    holding,
    moving,
    roastProgress,
    unloadProgress,
    grindProgress,
    handoffProgress,
    crankAngle,
    retry,
    retrying,
    accepted: phase !== "load-roaster",
    hint: hint || coffeePhaseText[phase].hint,
    story: coffeePhaseStory[phase],
    title: coffeePhaseText[phase].title,
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: (e: PointerEvent<SVGGElement>) => release(false, e.pointerId),
      onPointerCancel: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onLostPointerCapture: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onKeyDown: key,
      onBlur: () => release(true),
    },
  };
}
export type CoffeeProcessing = ReturnType<typeof useCoffeeProcessing>;
