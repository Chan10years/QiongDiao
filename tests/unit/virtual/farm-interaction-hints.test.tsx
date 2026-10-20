// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { TeaJourney } from "@/components/agriculture/tea-journey";
import { CoffeeJourney } from "@/components/agriculture/coffee-journey";
import { OriginJourney } from "@/components/agriculture/origin-journey";
import { PandanScene } from "@/components/agriculture/pandan-scene";
import { FarmDragGuide } from "@/components/agriculture/farm-drag-guide";
import { FarmTapGuide } from "@/components/agriculture/farm-tap-guide";
import { farmPresets } from "@/src/domain/agriculture/presets";

vi.mock("@/components/agriculture/circle-transition", () => ({
  CircleLink: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/agriculture/farm-reading", () => ({ FarmReadingLink: () => null }));

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.stubGlobal(
    "PointerEvent",
    class extends MouseEvent {
      pointerId = 1;
      pointerType = "mouse";
      isPrimary = true;
    },
  );
  vi.stubGlobal(
    "DOMPoint",
    class {
      constructor(
        public x: number,
        public y: number,
      ) {}
      matrixTransform() {
        return this;
      }
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  Object.defineProperty(SVGElement.prototype, "getScreenCTM", {
    configurable: true,
    value: () => ({ inverse: () => ({}) }),
  });
  Object.defineProperty(SVGElement.prototype, "setPointerCapture", {
    configurable: true,
    value: () => {},
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const cases = [
  ["tea", 0],
  ["tea", 2],
  ["coffee", 0],
  ["coffee", 1],
  ["coffee", 2],
  ["lychee", 0],
  ["lychee", 2],
  ["pandan", 0],
  ["pandan", 1],
  ["pandan", 2],
  ["pandan", 3],
  ["pandan", 5],
] as const;
it.each(cases)(
  "%s scene %i shows movement guidance only while held and restores idle feedback on cancel",
  (id, index) => {
    const preset = farmPresets.find((p) => p.id === id)!;
    const props = {
      preset,
      index,
      step: preset.steps[index],
      completed: false,
      error: "",
      onComplete: vi.fn(async () => {}),
      onRestart: vi.fn(),
      onBack: vi.fn(),
    };
    const { container } = render(
      id === "tea" ? (
        <TeaJourney {...props} />
      ) : id === "coffee" ? (
        <CoffeeJourney {...props} />
      ) : id === "lychee" ? (
        <OriginJourney {...props} />
      ) : (
        <PandanScene
          index={index}
          action={preset.steps[index].action}
          onComplete={async () => {}}
        />
      ),
    );
    const object = container.querySelector('svg [role="button"][tabindex="0"]')!;
    expect(object).toBeTruthy();
    expect(container.querySelector('.farm-drag-guide[data-visible="true"]')).toBeNull();
    fireEvent.pointerDown(object, { clientX: 300, clientY: 1100, button: 0, isPrimary: true });
    expect(container.querySelector('[data-interacting="true"]')).toBeTruthy();
    expect(container.querySelector('.farm-drag-guide[data-visible="true"]')).toBeTruthy();
    fireEvent.pointerCancel(object);
    expect(container.querySelector('[data-interacting="true"]')).toBeNull();
    expect(container.querySelector('.farm-drag-guide[data-visible="true"]')).toBeNull();
  },
);

it("keeps the last held guide in place during release fade even when the object returns home", () => {
  const { container, rerender } = render(
    <svg>
      <FarmDragGuide from={{ x: 100, y: 100 }} to={{ x: 500, y: 800 }} visible />
    </svg>,
  );
  rerender(
    <svg>
      <FarmDragGuide from={{ x: 200, y: 200 }} to={{ x: 500, y: 800 }} visible />
    </svg>,
  );
  const path = container.querySelector("path")!;
  const held = path.getAttribute("d");
  rerender(
    <svg>
      <FarmDragGuide from={{ x: 100, y: 100 }} to={{ x: 500, y: 800 }} visible={false} />
    </svg>,
  );
  expect(container.querySelector("path")).toBe(path);
  expect(path.getAttribute("d")).toBe(held);
  expect(container.querySelector(".farm-drag-guide")).toHaveAttribute("data-visible", "false");
});

it("holds a cue back until the visitor has been still for five seconds, then hides it on the next touch", () => {
  vi.useFakeTimers();
  const { container } = render(
    <svg>
      <FarmTapGuide visible />
    </svg>,
  );
  const cue = container.querySelector(".farm-tap-guide")!;
  expect(cue).toHaveAttribute("data-visible", "false");
  act(() => {
    vi.advanceTimersByTime(4900);
  });
  expect(cue).toHaveAttribute("data-visible", "false");
  act(() => {
    vi.advanceTimersByTime(200);
  });
  expect(cue).toHaveAttribute("data-visible", "true");
  fireEvent.pointerDown(window, { clientX: 10, clientY: 10, button: 0 });
  expect(cue).toHaveAttribute("data-visible", "false");
  act(() => {
    vi.advanceTimersByTime(5100);
  });
  expect(cue).toHaveAttribute("data-visible", "true");
});

it("never returns a cue once its visitor is known to have used it", () => {
  vi.useFakeTimers();
  const { container } = render(
    <svg>
      <FarmTapGuide visible dismissed />
    </svg>,
  );
  act(() => {
    vi.advanceTimersByTime(6000);
  });
  expect(container.querySelector(".farm-tap-guide")).toHaveAttribute("data-visible", "false");
});

it.each([
  ["tea", 1],
  ["lychee", 1],
  ["pandan", 4],
  ["coffee", 1],
] as const)(
  "%s click scene %i retires its tap cue after activation without replacing the fade overlay",
  (id, index) => {
    vi.useFakeTimers();
    const preset = farmPresets.find((p) => p.id === id)!;
    const props = {
      preset,
      index,
      step: preset.steps[index],
      completed: false,
      error: "",
      onComplete: vi.fn(async () => {}),
      onRestart: vi.fn(),
      onBack: vi.fn(),
    };
    const { container } = render(
      id === "tea" ? (
        <TeaJourney {...props} />
      ) : id === "coffee" ? (
        <CoffeeJourney {...props} />
      ) : id === "lychee" ? (
        <OriginJourney {...props} />
      ) : (
        <PandanScene
          index={index}
          action={preset.steps[index].action}
          onComplete={async () => {}}
        />
      ),
    );
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    const stage = container.querySelector("svg[data-testid]")!;
    expect(stage.querySelector('.farm-tap-guide[data-visible="true"]')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(5200);
    });
    const cue = stage.querySelector('.farm-tap-guide[data-visible="true"]')!;
    expect(cue).toBeTruthy();
    expect(cue).toHaveAttribute("pointer-events", "none");
    const object = stage.querySelector('[role="button"][tabindex="0"]')!;
    fireEvent.pointerDown(object, { clientX: 300, clientY: 1100, button: 0 });
    fireEvent.pointerUp(object, { clientX: 300, clientY: 1100, button: 0 });
    fireEvent.click(object);
    expect(cue.isConnected).toBe(true);
    expect(cue).toHaveAttribute("data-visible", "false");
  },
);
