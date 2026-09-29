// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Glass } from "@/components/virtual/glass";
import { cups, unknownAttributes, type Drink } from "@/src/domain/virtual/model";

afterEach(cleanup);
const material: Drink = {
  id: "test",
  name: "Test drink",
  category: "mixer",
  source: "manual",
  catalogId: null,
  liquid: true,
  alcohol: false,
  abv: 0,
  confirmed: true,
  attributes: unknownAttributes(),
};
const empty = {
  cupId: "straight_300" as const,
  portions: [],
  materials: [],
  color: null,
  opacity: null,
};

describe("glass presentation", () => {
  it("does not paint a liquid rectangle in an empty entry glass", () => {
    const { container } = render(<Glass {...empty} appearance="entry" />);
    expect(container.querySelector('[data-liquid="final"]')).toBeNull();
    expect(container.querySelector("svg")).toHaveAttribute("data-fill", "0");
  });
  it.each(cups)("preserves half-capacity height for $id", (cup) => {
    const { container } = render(
      <Glass
        {...empty}
        cupId={cup.id}
        materials={[material]}
        portions={[{ materialId: material.id, amountMl: cup.capacityMl / 2 }]}
      />,
    );
    expect(container.querySelector("svg")).toHaveAttribute("data-fill", "0.5");
    expect(container.querySelector('[data-liquid="final"]')).toHaveAttribute(
      "height",
      String((cup.height - 22) / 2),
    );
  });
  it("keeps clipping and reflection definitions unique across cups", () => {
    const { container } = render(
      <>
        <Glass {...empty} />
        <Glass {...empty} appearance="entry" />
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const element of container.querySelectorAll("[clip-path]")) {
      const id = element.getAttribute("clip-path")!.slice(5, -1);
      expect(ids).toContain(id);
    }
  });
});
