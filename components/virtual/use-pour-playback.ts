"use client";
import { useEffect, useRef, useState } from "react";
import type { Portion } from "@/src/domain/virtual/model";
import { pourFrame } from "./pour-timeline";

export function usePourPlayback(
  play: boolean,
  portions: Portion[],
  initial: Portion[],
  onFinish?: () => void,
) {
  const [clock, setClock] = useState({ signature: "", elapsed: 0 });
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  }, [onFinish]);
  const signature = JSON.stringify([portions, initial]);
  useEffect(() => {
    if (!play) return;
    const [target, start] = JSON.parse(signature) as [Portion[], Portion[]];
    let frame = 0;
    let total = 0;
    let previous: number | null = null;
    const tick = (now: number) => {
      // Hidden tabs pause the scene instead of silently completing the pour.
      if (previous !== null) total += now - previous;
      previous = now;
      setClock({ signature, elapsed: total });
      if (pourFrame(target, start, total).done) finish.current?.();
      else frame = requestAnimationFrame(tick);
    };
    const visibility = () => {
      cancelAnimationFrame(frame);
      previous = null;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };
    if (!document.hidden) frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [play, signature]);
  return pourFrame(
    portions,
    initial,
    play ? (clock.signature === signature ? clock.elapsed : 0) : Number.MAX_SAFE_INTEGER,
  );
}
