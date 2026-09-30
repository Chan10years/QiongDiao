// @vitest-environment jsdom
import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useFarmTimeline } from "@/components/agriculture/use-farm-timeline";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("counts only visible unpaused time, finishes once and cancels on unmount", () => {
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => frames.delete(key));
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const complete = vi.fn();
  const hook = renderHook(() => useFarmTimeline(300, complete));
  const frame = (time: number) =>
    act(() => {
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback(time));
    });
  act(() => {
    hook.result.current.start();
    hook.result.current.start();
  });
  frame(0);
  frame(100);
  expect(hook.result.current.progress).toBeCloseTo(1 / 3);
  act(() => hook.result.current.togglePause());
  frame(1000);
  expect(hook.result.current.progress).toBeCloseTo(1 / 3);
  act(() => hook.result.current.togglePause());
  frame(1100);
  hidden.mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  frame(5000);
  hidden.mockReturnValue(false);
  fireEvent(document, new Event("visibilitychange"));
  frame(5100);
  frame(5200);
  expect(hook.result.current.progress).toBeCloseTo(2 / 3);
  frame(5300);
  frame(5400);
  expect(complete).toHaveBeenCalledTimes(1);
  const leaving = renderHook(() => useFarmTimeline(300, complete));
  act(() => leaving.result.current.start());
  leaving.unmount();
  frame(8000);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(frames.size).toBe(0);
});
