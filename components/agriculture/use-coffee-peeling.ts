"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import type { Point } from "./use-origin-gesture";
import { coffeeSeedDeposit } from "./coffee-seed-deposit";

export const COFFEE_PEEL_PILE = { x: 310, y: 1260 };
export const COFFEE_PEEL_WORK = { x: 430, y: 1208 };
export const COFFEE_PEEL_SEEDS = { x: 430, y: 1232 };
export const COFFEE_PEEL_TARGET = { x: 650, y: 1265 };
type Step = "take" | "open" | "deposit" | "landing" | "auto" | "done";
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const inside = (p: Point, target: Point, rx: number, ry: number) =>
  ((p.x - target.x) / rx) ** 2 + ((p.y - target.y) / ry) ** 2 < 1;

export function useCoffeePeeling(enabled: boolean, svg: RefObject<SVGSVGElement | null>) {
  const [step, setStep] = useState<Step>("open");
  const liveStep = useRef<Step>("open");
  const [position, setPosition] = useState(COFFEE_PEEL_WORK);
  const livePosition = useRef(position);
  const [offset, setOffset] = useState(0);
  const [opened, setOpened] = useState<number[]>([]);
  const [deposited, setDeposited] = useState<number[]>([]);
  const [placed, setPlaced] = useState<Point[]>([]);
  const [releases, setReleases] = useState<Point[]>([]);
  const depositedRef = useRef<number[]>([]);
  const openedRef = useRef<number[]>([]);
  const [autoIndex, setAutoIndex] = useState(1);
  const [autoStage, setAutoStage] = useState<"take" | "open" | "deposit" | "landing">("take");
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState("");
  const drag = useRef<{ pointer: number; start: Point; origin: Point; offset: number } | null>(
    null,
  );
  const index = step === "auto" ? autoIndex : deposited.length;
  const displayStep = step === "auto" ? autoStage : step;
  function recordOpen(id: number) {
    if (openedRef.current.includes(id)) return;
    openedRef.current = [...openedRef.current, id];
    setOpened(openedRef.current);
  }
  function recordDeposit(id: number, p: Point) {
    if (depositedRef.current.includes(id)) return;
    depositedRef.current = [...depositedRef.current, id];
    const landing = coffeeSeedDeposit(p, id);
    setPlaced((v) => [...v, landing.to]);
    setReleases((v) => [...v, landing.from]);
    setDeposited(depositedRef.current);
  }
  function place(p: Point) {
    livePosition.current = p;
    setPosition(p);
  }
  function change(next: Step) {
    liveStep.current = next;
    setStep(next);
  }
  function take() {
    place(COFFEE_PEEL_WORK);
    setOffset(0);
    change("open");
    setHint("");
  }
  function open() {
    setOffset(110);
    recordOpen(depositedRef.current.length);
    change("deposit");
    place(COFFEE_PEEL_SEEDS);
    setHint("");
  }
  function deposit() {
    const id = depositedRef.current.length;
    if (id >= 3) return;
    recordDeposit(id, livePosition.current);
    place(COFFEE_PEEL_TARGET);
    change("landing");
    setHint("");
  }
  useEffect(() => {
    if (!enabled || step !== "landing" || deposited.length !== 1) return;
    const timer = window.setTimeout(() => {
      liveStep.current = "auto";
      setStep("auto");
      livePosition.current = COFFEE_PEEL_PILE;
      setPosition(COFFEE_PEEL_PILE);
      setOffset(0);
    }, 600);
    return () => clearTimeout(timer);
  }, [enabled, step, deposited.length]);
  useEffect(() => {
    if (!enabled || step !== "auto") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 650 : 2700;
    let elapsed = 0,
      previous = performance.now(),
      frame = 0;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const pointBetween = (from: Point, to: Point, t: number, arc = 0) => ({
      x: from.x + (to.x - from.x) * ease(t),
      y: from.y + (to.y - from.y) * ease(t) - Math.sin(Math.PI * t) * arc,
    });
    function tick(now: number) {
      if (!document.hidden) elapsed += Math.min(60, now - previous);
      previous = now;
      // Commit crossings even when a frame falls just after the cycle boundary.
      for (let i = 1; i <= 2; i++) {
        const local = elapsed / duration - (i - 1);
        if (local >= 0.56) recordOpen(i);
        if (local >= 0.94) recordDeposit(i, { x: 630 + i * 19, y: 1260 + i * 7 });
      }
      if (elapsed >= duration * 2) {
        liveStep.current = "done";
        setStep("done");
        return;
      }
      const cycle = Math.floor(elapsed / duration);
      const t = elapsed / duration - cycle;
      setAutoIndex(cycle + 1);
      if (t < 0.3) {
        setAutoStage("take");
        setOffset(0);
        setPosition(pointBetween(COFFEE_PEEL_PILE, COFFEE_PEEL_WORK, t / 0.3, reduced ? 0 : 45));
      } else if (t < 0.56) {
        setAutoStage("open");
        setPosition(COFFEE_PEEL_WORK);
        setOffset(110 * ease((t - 0.3) / 0.26));
      } else if (t < 0.94) {
        setAutoStage("deposit");
        setPosition(
          pointBetween(
            COFFEE_PEEL_SEEDS,
            { x: 630 + (cycle + 1) * 19, y: 1260 + (cycle + 1) * 7 },
            (t - 0.56) / 0.38,
            reduced ? 0 : 25,
          ),
        );
      } else setAutoStage("landing");
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, step]);
  function point(e: PointerEvent<SVGGElement>) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function release(cancelled = false, pointer?: number) {
    const d = drag.current;
    if (!d || (pointer !== undefined && pointer !== d.pointer)) return;
    drag.current = null;
    setHolding(false);
    if (liveStep.current === "take") {
      if (!cancelled && inside(livePosition.current, COFFEE_PEEL_WORK, 85, 65)) take();
      else {
        place(COFFEE_PEEL_PILE);
        setHint("从果堆取一颗红果，移到中间剥开。");
      }
    } else if (liveStep.current === "open") {
      if (!cancelled && d.offset >= 90) open();
      else {
        setOffset(0);
        setHint("抓住果皮向右拨开，露出里面的两颗种子。");
      }
    } else if (liveStep.current === "deposit") {
      if (!cancelled && inside(livePosition.current, COFFEE_PEEL_TARGET, 115, 48)) deposit();
      else {
        place(COFFEE_PEEL_SEEDS);
        setHint("把剥好的种子放进右侧竹盆，再松手。");
      }
    }
    if (cancelled) setHint("操作已停下，可以继续。");
  }
  const handlers = {
    onPointerDown(e: PointerEvent<SVGGElement>) {
      if (
        !enabled ||
        ["landing", "auto", "done"].includes(liveStep.current) ||
        depositedRef.current.length === 3 ||
        drag.current ||
        (e.pointerType === "mouse" && e.button !== 0)
      )
        return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = {
        pointer: e.pointerId,
        start: point(e),
        origin: livePosition.current,
        offset: 0,
      };
      setHolding(true);
      setHint("");
    },
    onPointerMove(e: PointerEvent<SVGGElement>) {
      const d = drag.current;
      if (!enabled || !d || d.pointer !== e.pointerId) return;
      const p = point(e);
      if (liveStep.current === "open") {
        d.offset = clamp(p.x - d.start.x, 0, 110);
        setOffset(d.offset);
      } else
        place({
          x: clamp(d.origin.x + p.x - d.start.x, 110, 750),
          y: clamp(d.origin.y + p.y - d.start.y, 1040, 1390),
        });
    },
    onPointerUp: (e: PointerEvent<SVGGElement>) => release(false, e.pointerId),
    onPointerCancel: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
    onLostPointerCapture: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
    onBlur: () => release(true),
    onKeyDown(e: KeyboardEvent<SVGGElement>) {
      if (
        !enabled ||
        e.repeat ||
        !["Enter", " "].includes(e.key) ||
        ["landing", "auto", "done"].includes(liveStep.current) ||
        depositedRef.current.length === 3
      )
        return;
      e.preventDefault();
      if (liveStep.current === "take") take();
      else if (liveStep.current === "open") open();
      else {
        place(COFFEE_PEEL_TARGET);
        deposit();
      }
    },
  };
  return {
    step,
    displayStep,
    automatic: step === "auto" || step === "done",
    position,
    offset,
    opened,
    deposited,
    placed,
    releases,
    index,
    holding,
    handlers,
    label:
      step === "take"
        ? `从果堆取出红果${index + 1}`
        : step === "open"
          ? `拨开果皮${index + 1}`
          : `放入剥好的种子${index + 1}`,
    hint:
      hint ||
      (step === "take"
        ? "从左侧果堆取一颗红果，移到中间剥开。"
        : step === "open"
          ? "抓住果皮向右拨开，露出里面的两颗种子。"
          : step === "deposit"
            ? "把剥好的种子移入右侧竹盆。"
            : "其余红果依次剥开，种子入盆，果皮收进竹篮。"),
  };
}
export type CoffeePeeling = ReturnType<typeof useCoffeePeeling>;
