// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
import { VirtualSessionClient } from "@/components/virtual/session-client";
import { estimateMix } from "@/src/domain/virtual/estimate";
import type { LegacyVirtualSessionSnapshot } from "@/src/domain/virtual/legacy-snapshot";
import {
  FLOW_VERSION,
  getCup,
  unknownAttributes,
  type Drink,
  type MixResult,
  type VirtualSession,
} from "@/src/domain/virtual/model";

const originalMatrix = Object.getOwnPropertyDescriptor(SVGSVGElement.prototype, "getScreenCTM");
beforeEach(() => {
  // jsdom does not implement SVG layout; real viewport travel is covered by Playwright.
  Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", {
    configurable: true,
    value: () => ({ d: 1, f: 0 }),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  if (originalMatrix)
    Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", originalMatrix);
  else Reflect.deleteProperty(SVGSVGElement.prototype, "getScreenCTM");
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

function sessions(previousVersion: number) {
  const materials: Drink[] = ["a", "b"].map((id) => ({
    id,
    name: id,
    category: "mixer",
    source: "manual",
    catalogId: null,
    confirmed: true,
    liquid: true,
    alcohol: false,
    abv: 0,
    attributes: {
      ...unknownAttributes(),
      color: "#654321",
      opacity: 0.9,
      flavors: ["甜"],
    },
  }));
  const portions = materials.map((item) => ({ materialId: item.id, amountMl: 100 }));
  const draft = {
    cupId: "straight_300" as const,
    portions,
    preferences: null,
    version: 1,
    source: "ai" as const,
    proposalId: null,
  };
  const previous: MixResult = {
    ...estimateMix(materials, draft),
    id: `result-v${previousVersion}`,
    recipeId: `recipe-v${previousVersion}`,
    recipeVersion: previousVersion,
    parentRecipeId: null,
    feedbackId: null,
    draftVersion: 1,
    cup: getCup(draft.cupId),
    materials,
    portions,
    source: "ai",
    engineVersion: "linear-rgb-v1",
  };
  const pending: LegacyVirtualSessionSnapshot = {
    id: "session",
    flowVersion: FLOW_VERSION,
    version: 7,
    state: "TASTE_PROPOSAL",
    snapshotId: "snapshot",
    candidates: materials,
    confirmed: materials,
    materials,
    recommendationSetId: "recommendations",
    recommendations: [],
    draft,
    result: previous,
    proposal: {
      id: "proposal",
      baseDraftVersion: 1,
      baseResultId: previous.id,
      feedbackId: "feedback",
      portions,
      reason: "微调甜度",
      unusedReasons: {},
      unmetGoals: [],
      status: "pending",
    },
    feedback: {
      id: "feedback",
      resultId: previous.id,
      recipeId: previous.recipeId,
      tasted: true,
      consistency: "same",
      deltas: { sweetness: -1, acidity: 0, body: 0, alcoholIntensity: 0 },
      notes: "",
      satisfied: false,
    },
    feedbackHistory: [],
    imageId: null,
  };
  const accepted: VirtualSession = {
    ...pending,
    version: 8,
    state: "RESULT",
    result: {
      ...previous,
      id: `result-v${previousVersion + 1}`,
      recipeVersion: previousVersion + 1,
      parentRecipeId: previous.recipeId,
    },
  };
  return { pending, accepted };
}

it.each([1, 2])(
  "replays a stored result without exposing its historical version %i",
  async (previousVersion) => {
    const { accepted } = sessions(previousVersion);
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ data: accepted }),
      })),
    );

    const { container } = render(<VirtualSessionClient id="session" />);
    fireEvent.click(await screen.findByRole("button", { name: "重播调饮" }));

    await waitFor(() => {
      expect(screen.getByText("虚拟预估")).toBeInTheDocument();
      expect(container.querySelector(".glass-scene")).toHaveAttribute(
        "data-pour-phase",
        "descending",
      );
    });
    expect(sessionStorage.getItem("animate:session")).toBeNull();
  },
);
