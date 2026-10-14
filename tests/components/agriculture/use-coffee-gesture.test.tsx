// @vitest-environment jsdom
import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { KeyboardEvent } from "react";
import { useCoffeeGesture } from "@/components/agriculture/use-coffee-gesture";
import { coffeeCanPour, coffeeDropInside } from "@/components/agriculture/coffee-layout";

let frames: Map<number, FrameRequestCallback>, clock: number, id: number;
beforeEach(() => {
  frames = new Map();
  clock = 0;
  id = 0;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    frames.set(++id, fn);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => frames.delete(key));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function advance(ms: number) {
  for (let i = 0; i < ms; i += 20)
    act(() => {
      clock += 20;
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((fn) => fn(clock));
    });
}
function key(value = "Enter") {
  return {
    key: value,
    repeat: false,
    preventDefault: vi.fn(),
  } as unknown as KeyboardEvent<SVGGElement>;
}

it("accepts visible container openings and only pours from a lip above the filter", () => {
  expect(coffeeDropInside(0, { x: 430, y: 1380 })).toBe(true);
  expect(coffeeDropInside(0, { x: 660, y: 860 })).toBe(false);
  expect(coffeeDropInside(1, { x: 650, y: 725 })).toBe(true);
  expect(coffeeDropInside(1, { x: 600, y: 1180 })).toBe(false);
  expect(coffeeCanPour({ x: 543, y: 1090 })).toBe(true);
  expect(coffeeCanPour({ x: 662, y: 1171 })).toBe(false);
  expect(coffeeCanPour({ x: 462, y: 1400 })).toBe(false);
});

it("advances accepted processing once, pauses hidden time and cancels on unmount", () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const complete = vi.fn().mockResolvedValue(undefined);
  const hook = renderHook(() => useCoffeeGesture(0, false, complete, { current: null }));
  act(() => hook.result.current.handlers.onKeyDown(key()));
  expect(hook.result.current.detached).toBe(true);
  act(() => hook.result.current.handlers.onKeyDown(key()));
  advance(1200);
  hidden.mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  advance(15000);
  expect(complete).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  advance(500);
  expect(complete).toHaveBeenCalledTimes(1);
  advance(5000);
  expect(complete).toHaveBeenCalledTimes(1);
  hook.unmount();
  const leaving = renderHook(() => useCoffeeGesture(1, false, complete, { current: null }));
  act(() => leaving.result.current.handlers.onKeyDown(key()));
  leaving.unmount();
  advance(12000);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(frames.size).toBe(0);
});

it("keeps partial water on release and window blur; resuming finishes exactly once", () => {
  const complete = vi.fn().mockResolvedValue(undefined);
  const hook = renderHook(() => useCoffeeGesture(2, false, complete, { current: null }));
  act(() => hook.result.current.handlers.onKeyDown(key(" ")));
  advance(800);
  act(() => hook.result.current.handlers.onKeyUp(key(" ")));
  const partial = hook.result.current.water;
  expect(partial).toBeGreaterThan(0);
  expect(partial).toBeLessThan(1);
  advance(1000);
  expect(hook.result.current.water).toBe(partial);
  act(() => hook.result.current.handlers.onKeyDown(key(" ")));
  advance(500);
  fireEvent(window, new Event("blur"));
  const blurred = hook.result.current.water;
  advance(1000);
  expect(hook.result.current.water).toBe(blurred);
  act(() => hook.result.current.handlers.onKeyDown(key(" ")));
  advance(5000);
  expect(hook.result.current.water).toBe(1);
  expect(complete).toHaveBeenCalledTimes(1);
});

it("reduced motion preserves the phase order and retries cannot overlap", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const complete = vi.fn().mockResolvedValue(undefined);
  const hook = renderHook(() => useCoffeeGesture(1, false, complete, { current: null }));
  act(() => hook.result.current.handlers.onKeyDown(key()));
  advance(1000);
  expect(complete).toHaveBeenCalledTimes(1);
  let resolve!: () => void;
  complete.mockImplementation(
    () =>
      new Promise<void>((r) => {
        resolve = r;
      }),
  );
  let pending!: Promise<void>;
  act(() => {
    pending = hook.result.current.retry();
    void hook.result.current.retry();
  });
  expect(complete).toHaveBeenCalledTimes(2);
  await act(async () => {
    resolve();
    await pending;
  });
  expect(hook.result.current.retrying).toBe(false);
});

it("waits for centering, roasting and transfer before advancing to brewing", () => {
  const complete = vi.fn().mockResolvedValue(undefined);
  const hook = renderHook(() => useCoffeeGesture(1, false, complete, { current: null }));
  act(() => hook.result.current.handlers.onKeyDown(key()));
  advance(1100);
  expect(hook.result.current.phase).toBe(1);
  expect(complete).not.toHaveBeenCalled();
  advance(1500);
  expect(hook.result.current.phase).toBe(2);
  expect(complete).not.toHaveBeenCalled();
  advance(1700);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(hook.result.current.phase).toBe(2);
});
