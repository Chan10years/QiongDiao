// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { usePourPlayback } from "@/components/virtual/use-pour-playback";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("pauses hidden time and never skips the injection", () => {
  let pending: FrameRequestCallback | undefined;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    pending = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    pending = undefined;
  });
  let hidden = false;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  const finish = vi.fn();
  const { result } = renderHook(() =>
    usePourPlayback(true, [{ materialId: "a", amountMl: 100 }], [], finish),
  );
  const tick = (now: number) =>
    act(() => {
      pending?.(now);
    });
  tick(0);
  tick(1000);
  const volume = result.current.visible[0].amountMl;
  act(() => {
    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(pending).toBeUndefined();
  expect(finish).not.toHaveBeenCalled();
  act(() => {
    hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  tick(10000);
  expect(result.current.visible[0].amountMl).toBe(volume);
  tick(12000);
  expect(result.current.done).toBe(true);
  expect(finish).toHaveBeenCalledTimes(1);
});
