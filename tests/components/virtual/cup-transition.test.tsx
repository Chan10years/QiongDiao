// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CupTransition } from "@/components/virtual/cup-transition";
import { unknownAttributes, type Drink } from "@/src/domain/virtual/model";

const drink: Drink = {
  id: "drink",
  name: "Test",
  category: "mixer",
  source: "manual",
  catalogId: null,
  liquid: true,
  alcohol: false,
  abv: 0,
  confirmed: true,
  attributes: unknownAttributes(),
};
const props = {
  cupId: "straight_300" as const,
  materials: [drink],
  portions: [{ materialId: drink.id, amountMl: 150 }],
  color: null,
  opacity: null,
};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("cup exchange", () => {
  it("keeps the outgoing snapshot while the current cup is edited, then cleans it up", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const { container, rerender } = render(<CupTransition {...props} />);
    rerender(<CupTransition {...props} cupId="tall_400" />);
    expect(container.querySelector(".cup-leaving svg")).toHaveAttribute("data-fill", "0.5");
    rerender(
      <CupTransition
        {...props}
        cupId="tall_400"
        portions={[{ materialId: drink.id, amountMl: 80 }]}
      />,
    );
    expect(container.querySelector(".cup-leaving svg")).toHaveAttribute("data-fill", "0.5");
    expect(container.querySelector(".cup-arriving svg")).toHaveAttribute("data-fill", "0.2");
    act(() => vi.advanceTimersByTime(800));
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });
  it("keeps only the latest incoming cup after rapid switches", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const { container, rerender } = render(<CupTransition {...props} />);
    rerender(<CupTransition {...props} cupId="tall_400" />);
    rerender(<CupTransition {...props} cupId="short_200" />);
    expect(container.querySelectorAll("svg")).toHaveLength(2);
    expect(container.querySelector(".cup-transition")).toHaveAttribute("data-cup-id", "short_200");
    act(() => vi.advanceTimersByTime(800));
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(container.querySelector("svg")).toHaveAttribute("data-fill", "0.75");
  });
  it("cleans outgoing content immediately for reduced motion", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { container, rerender } = render(<CupTransition {...props} />);
    rerender(<CupTransition {...props} cupId="short_200" />);
    act(() => vi.advanceTimersByTime(0));
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });
});
