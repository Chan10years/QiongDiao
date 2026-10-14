// @vitest-environment jsdom
import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { KeyboardEvent } from "react";
import { usePandanGesture } from "@/components/agriculture/use-pandan-gesture";
let frames: Map<number, FrameRequestCallback>, clock: number, id: number;
beforeEach(() => {
  frames = new Map();
  clock = 0;
  id = 0;
  vi.useFakeTimers();
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    frames.set(++id, fn);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => frames.delete(key));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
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
const key = () =>
  ({
    key: "Enter",
    repeat: false,
    preventDefault: vi.fn(),
  }) as unknown as KeyboardEvent<SVGGElement>;
it("stops on release/blur/hidden, retains volumes, and requires a new gesture for the second 120 ml", () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const complete = vi.fn().mockResolvedValue(undefined),
    h = renderHook(() => usePandanGesture(6, { current: null }, complete));
  act(() => h.result.current.handlers.onKeyDown(key()));
  advance(600);
  act(() => h.result.current.handlers.onKeyUp(key()));
  let amount = h.result.current.amounts[0];
  advance(500);
  expect(h.result.current.amounts[0]).toBe(amount);
  act(() => h.result.current.handlers.onKeyDown(key()));
  advance(200);
  fireEvent(window, new Event("blur"));
  amount = h.result.current.amounts[0];
  advance(500);
  expect(h.result.current.amounts[0]).toBe(amount);
  act(() => h.result.current.handlers.onKeyDown(key()));
  advance(200);
  hidden.mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  amount = h.result.current.amounts[0];
  advance(500);
  expect(h.result.current.amounts[0]).toBe(amount);
  hidden.mockReturnValue(false);
  act(() => h.result.current.handlers.onKeyDown(key()));
  advance(5000);
  expect(h.result.current.amounts).toEqual([120, 0]);
  expect(complete).not.toHaveBeenCalled();
  act(() => h.result.current.handlers.onKeyDown(key()));
  advance(5000);
  expect(h.result.current.amounts).toEqual([120, 120]);
  act(() => vi.advanceTimersByTime(450));
  expect(complete).toHaveBeenCalledTimes(1);
  h.unmount();
  expect(complete.mock.calls[0][0].aborted).toBe(true);
  expect(frames.size).toBe(0);
});
it("leaving during result feedback cancels save; restored completion never re-awards", () => {
  const complete = vi.fn().mockResolvedValue(undefined),
    h = renderHook(() => usePandanGesture(1, { current: null }, complete));
  act(() => h.result.current.handlers.onKeyDown(key()));
  h.unmount();
  act(() => vi.advanceTimersByTime(1000));
  expect(complete).not.toHaveBeenCalled();
  const restored = renderHook(() => usePandanGesture(6, { current: null }, complete, true));
  expect(restored.result.current.amounts).toEqual([120, 120]);
  act(() => vi.advanceTimersByTime(1000));
  expect(complete).not.toHaveBeenCalled();
});
