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
import { useCoffeePeeling } from "./use-coffee-peeling";

export type CoffeeHarvestPhase =
  "pick" | "sort" | "focus" | "peel" | "wash" | "dry" | "hull" | "ready";
const order: CoffeeHarvestPhase[] = ["pick", "sort", "peel", "wash", "dry", "hull", "ready"];
export const coffeeHarvestText: Record<
  CoffeeHarvestPhase,
  { title: string; hint: string; story: string }
> = {
  pick: {
    title: "摘果入篮",
    hint: "摘下来，放进篮子",
    story: "咖啡，先是一颗果实。归侨带来的种植经验，在兴隆的农场里生根。",
  },
  sort: {
    title: "分拣鲜果",
    hint: "挑选桌上亮起的红熟果",
    story: "先挑出成熟的红色咖啡果，让这一批果实的成熟度更一致。",
  },
  focus: {
    title: "挑一颗红熟果",
    hint: "看看红果里藏着什么",
    story: "挑出一颗红熟果，剥开它，看看里面的种子。",
  },
  peel: {
    title: "去果皮",
    hint: "剥开挑出的红果，再把种子放入右侧竹盆",
    story: "剥去果皮和果肉，里面才是包裹着黏液与内果皮的种子。",
  },
  wash: {
    title: "脱胶清洗",
    hint: "按住竹盆里的竹刷，左右来回清洗豆子",
    story: "清水洗去豆子表面的黏液，轻轻翻动，让每颗豆子都洗得干净。",
  },
  dry: {
    title: "摊晒干燥",
    hint: "握住木耙左右推开，让湿豆均匀摊开",
    story: "把带壳豆均匀摊开，在阳光下翻晒，让水分慢慢散去。",
  },
  hull: {
    title: "脱壳成生豆",
    hint: "按住木辊上下碾压，让干燥外壳脱落",
    story: "脱去干燥的内果皮，青绿色的咖啡生豆就露出来了。",
  },
  ready: {
    title: "咖啡生豆已备好",
    hint: "五道采后工序完成，准备入炉烘焙",
    story: "从红熟果到生豆，接下来通过烘焙发展咖啡的香气。",
  },
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function useCoffeeHarvest(
  enabled: boolean,
  svg: RefObject<SVGSVGElement | null>,
  onComplete: () => Promise<void>,
) {
  const [phase, setPhase] = useState<CoffeeHarvestPhase>("pick");
  const livePhase = useRef(phase);
  const [selected, setSelected] = useState<number[]>([]);
  const selectedRef = useRef<number[]>([]);
  const [selectionMoving, setSelectionMoving] = useState(false);
  const [arriving, setArriving] = useState(false);
  const peeling = useCoffeePeeling(enabled && phase === "peel" && !selectionMoving, svg);
  const [progress, setProgress] = useState(0);
  const distance = useRef(0);
  const [toolX, setToolX] = useState(430);
  const [toolY, setToolY] = useState(1250);
  const toolRef = useRef(430);
  const [hint, setHint] = useState("");
  const [holding, setHolding] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const submitted = useRef(false);
  const callback = useRef(onComplete);
  const drag = useRef<{
    pointer: number;
    start: Point;
    origin: number;
    id: number;
    offset: number;
  } | null>(null);
  useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);
  function enter(next: CoffeeHarvestPhase) {
    livePhase.current = next;
    setPhase(next);
    distance.current = 0;
    setProgress(0);
    toolRef.current = next === "hull" ? 1250 : 430;
    setToolX(430);
    setToolY(1250);
    setHint("");
    drag.current = null;
    setHolding(false);
  }
  async function begin() {
    if (enabled && livePhase.current === "pick") {
      setArriving(true);
      enter("sort");
    }
  }
  useEffect(() => {
    if (!arriving) return;
    const timer = window.setTimeout(
      () => setArriving(false),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 1500,
    );
    return () => clearTimeout(timer);
  }, [arriving]);
  const complete =
    phase === "sort"
      ? selected.length === 1
      : phase === "peel"
        ? peeling.deposited.length === 3
        : progress >= 1;
  useEffect(() => {
    if (!enabled || ["pick", "sort", "focus"].includes(phase) || (phase !== "ready" && !complete))
      return;
    const timer = setTimeout(
      () => {
        if (phase === "ready") {
          if (!submitted.current) {
            submitted.current = true;
            void callback.current();
          }
        } else {
          const next = order[order.indexOf(phase) + 1];
          livePhase.current = next;
          setPhase(next);
          distance.current = 0;
          setProgress(0);
          toolRef.current = next === "hull" ? 1250 : 430;
          setToolX(430);
          setToolY(1250);
          setHint("");
          drag.current = null;
          setHolding(false);
        }
      },
      phase === "ready" ? 900 : 850,
    );
    return () => clearTimeout(timer);
  }, [phase, complete, enabled]);
  useEffect(() => {
    if (!enabled || selected.length !== 1) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = window.setTimeout(
      () => {
        livePhase.current = "peel";
        setPhase("peel");
        setSelectionMoving(false);
      },
      reduced ? 80 : 900,
    );
    return () => {
      clearTimeout(reveal);
    };
  }, [enabled, selected]);
  function select(id: number) {
    if (!enabled || arriving || livePhase.current !== "sort" || selectedRef.current.length === 1)
      return;
    if (id >= 3) {
      setHint("这颗还是青果，请选择红色成熟果");
      return;
    }
    if (selectedRef.current.includes(id)) return;
    selectedRef.current = [...selectedRef.current, id];
    setSelected(selectedRef.current);
    setSelectionMoving(true);
    enter("focus");
    setHint("");
  }
  function point(e: PointerEvent<SVGGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function addTravel(next: number) {
    const travel = Math.abs(next - toolRef.current);
    toolRef.current = next;
    if (livePhase.current === "hull") setToolY(next);
    else setToolX(next);
    distance.current += travel;
    setProgress(
      Math.min(
        1,
        distance.current /
          (livePhase.current === "hull" ? 650 : livePhase.current === "dry" ? 900 : 1100),
      ),
    );
  }
  function handlers(id = 0) {
    return {
      onPointerDown: (e: PointerEvent<SVGGElement>) => {
        if (!enabled || complete || drag.current || (e.pointerType === "mouse" && e.button !== 0))
          return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          pointer: e.pointerId,
          start: point(e),
          origin: toolRef.current,
          id,
          offset: 0,
        };
        setHolding(true);
        setHint("");
      },
      onPointerMove: (e: PointerEvent<SVGGElement>) => {
        const d = drag.current;
        if (!d || d.pointer !== e.pointerId || complete) return;
        const p = point(e);
        const vertical = livePhase.current === "hull";
        const delta = vertical ? p.y - d.start.y : p.x - d.start.x;
        addTravel(clamp(d.origin + delta, vertical ? 1195 : 300, vertical ? 1325 : 560));
      },
      onPointerUp: (e: PointerEvent<SVGGElement>) => release(false, e.pointerId),
      onPointerCancel: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onLostPointerCapture: (e: PointerEvent<SVGGElement>) => release(true, e.pointerId),
      onBlur: () => release(true),
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (!enabled || complete || e.repeat) return;
        if (
          ["wash", "dry", "hull"].includes(livePhase.current) &&
          (livePhase.current === "hull"
            ? ["Enter", " ", "ArrowUp", "ArrowDown"]
            : ["Enter", " ", "ArrowLeft", "ArrowRight"]
          ).includes(e.key)
        ) {
          e.preventDefault();
          if (livePhase.current === "hull")
            addTravel(
              e.key === "ArrowUp"
                ? 1195
                : e.key === "ArrowDown"
                  ? 1325
                  : toolRef.current > 1250
                    ? 1195
                    : 1325,
            );
          else
            addTravel(
              e.key === "ArrowLeft"
                ? 300
                : e.key === "ArrowRight"
                  ? 560
                  : toolRef.current > 430
                    ? 300
                    : 560,
            );
        }
      },
    };
  }
  function release(cancelled = false, pointer?: number) {
    const d = drag.current;
    if (!d || (pointer !== undefined && pointer !== d.pointer)) return;
    drag.current = null;
    setHolding(false);
    if (cancelled) setHint("操作已停下，可以继续");
  }
  async function retry() {
    if (retrying || phase !== "ready") return;
    setRetrying(true);
    try {
      await callback.current();
    } finally {
      setRetrying(false);
    }
  }
  return {
    phase,
    begin,
    select,
    handlers,
    selected,
    selectionMoving,
    arriving,
    peeled: peeling.deposited,
    peeling,
    progress,
    toolX,
    toolY,
    holding,
    changing: complete && ["peel", "wash", "dry", "hull"].includes(phase),
    retry,
    retrying,
    title: coffeeHarvestText[phase].title,
    hint: phase === "peel" ? peeling.hint : hint || coffeeHarvestText[phase].hint,
    story: coffeeHarvestText[phase].story,
  };
}
export type CoffeeHarvest = ReturnType<typeof useCoffeeHarvest>;
