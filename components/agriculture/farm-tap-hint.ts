"use client";

import { useEffect, useSyncExternalStore, useState } from "react";

/** A cue waits for a quiet spell so it never competes with the visitor's own attempt. */
export const TAP_HINT_IDLE_MS = 5000;
const birdSeenKey = "farm:v1:bird-hint-seen";
const wakeEvents = ["pointerdown", "keydown", "wheel"] as const;

let birdSeen = false;
const birdWatchers = new Set<() => void>();

function setBirdSeen(next: boolean) {
  if (birdSeen === next) return;
  birdSeen = next;
  birdWatchers.forEach((notify) => notify());
}

export function markFarmBirdHintSeen() {
  setBirdSeen(true);
  try {
    localStorage.setItem(birdSeenKey, "1");
  } catch {
    /* The cue still retires for this visit. */
  }
}

export function useFarmBirdHintSeen() {
  const seen = useSyncExternalStore(
    (notify) => {
      birdWatchers.add(notify);
      return () => birdWatchers.delete(notify);
    },
    () => birdSeen,
    () => false,
  );
  useEffect(() => {
    try {
      setBirdSeen(localStorage.getItem(birdSeenKey) === "1");
    } catch {
      /* Without storage the cue simply stays available. */
    }
  }, []);
  return seen;
}

/** Turns true only after the page has gone `idleMs` without a pointer, key, or wheel event. */
export function useTapHintIdle(enabled: boolean, idleMs = TAP_HINT_IDLE_MS) {
  const [rested, setRested] = useState(false);
  const [restedFor, setRestedFor] = useState(enabled);
  // Re-arming during render keeps a new wait window from inheriting the previous one's result.
  if (restedFor !== enabled) {
    setRestedFor(enabled);
    setRested(false);
  }
  useEffect(() => {
    if (!enabled) return;
    let timer = window.setTimeout(() => setRested(true), idleMs);
    function wake() {
      setRested(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setRested(true), idleMs);
    }
    wakeEvents.forEach((type) =>
      window.addEventListener(type, wake, { capture: true, passive: true }),
    );
    return () => {
      window.clearTimeout(timer);
      wakeEvents.forEach((type) => window.removeEventListener(type, wake, { capture: true }));
    };
  }, [enabled, idleMs]);
  return enabled && rested;
}
