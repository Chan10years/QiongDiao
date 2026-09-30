"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Count visible, unpaused time only. Leaving a farm cancels its pending transition.
export function useFarmTimeline(duration: number, onComplete: () => void) {
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const elapsed = useRef(0);
  const started = useRef(false);
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    if (!running || paused) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      if (document.hidden) last = null;
      else {
        if (last !== null) elapsed.current += Math.min(now - last, 100);
        last = now;
        const value = Math.min(1, elapsed.current / duration);
        setProgress(value);
        if (value === 1) {
          setRunning(false);
          done.current();
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const visibility = () => {
      last = null;
    };
    document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [duration, paused, running]);
  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    elapsed.current = 0;
    setProgress(0);
    setRunning(true);
  }, []);
  return { running, paused, progress, start, togglePause: () => setPaused((value) => !value) };
}
