// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { VirtualSessionClient } from "@/components/virtual/session-client";
import { FLOW_VERSION, unknownAttributes, type VirtualSession } from "@/src/domain/virtual/model";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
// Layout and playback are covered by browser tests; complete the injection deterministically.
vi.mock("@/components/virtual/cup-transition", () => ({
  CupTransition: ({ play, onFinish }: { play: boolean; onFinish: () => void }) => {
    useEffect(() => {
      if (play) onFinish();
    }, [play, onFinish]);
    return null;
  },
}));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

function fixture(partial = false) {
  const drink = {
    id: "manual-juice",
    name: "测试果汁",
    source: "manual" as const,
    category: "mixer" as const,
    catalogId: null,
    liquid: true,
    confirmed: true,
    alcohol: false,
    abv: 0,
    attributes: {
      ...unknownAttributes(),
      ...(partial
        ? {
            color: "#123456",
            opacity: 0,
            provenance: "ai-attributes:known_category",
          }
        : {}),
    },
  };
  return {
    id: "retry-session",
    flowVersion: FLOW_VERSION,
    version: 4,
    state: "WORKBENCH",
    snapshotId: "snapshot",
    candidates: [drink],
    confirmed: [drink],
    materials: [drink],
    recommendationSetId: "recommendations",
    recommendations: [],
    draft: {
      cupId: "straight_300",
      portions: [{ materialId: drink.id, amountMl: 70 }],
      preferences: { sweetness: 2, acidity: 4, body: 3 },
      version: 1,
      source: "manual",
      proposalId: null,
    },
    result: null,
    proposal: null,
    feedback: null,
    feedbackHistory: [],
    imageId: null,
  } satisfies VirtualSession;
}
function setup({
  partial = false,
  unknown = false,
  alwaysFail = false,
  complete = false,
  saveFails = false,
} = {}) {
  const current: VirtualSession = structuredClone(fixture(partial));
  if (complete)
    current.materials[0].attributes = {
      ...unknownAttributes(),
      color: "#123456",
      opacity: 0,
      flavors: ["甜"],
    };
  const commands: { action: string; body: Record<string, unknown> }[] = [];
  let enrichments = 0;
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
    if (!init?.method) return { ok: true, json: async () => ({ data: structuredClone(current) }) };
    const action = _url.split("/").at(-1)!;
    const body = JSON.parse(init.body as string);
    commands.push({ action, body });
    expect(body.expectedVersion).toBe(current.version);
    if (action === "estimate-attributes") {
      enrichments++;
      if (alwaysFail || enrichments === 1)
        return {
          ok: false,
          json: async () => ({
            error: { code: "PROVIDER_UNAVAILABLE", message: "临时服务不可用" },
          }),
        };
      if (!unknown) {
        // Reproduce the server's merge-only-missing contract; retain trusted appearance.
        current.materials[0].attributes.flavors = ["果香"];
        current.materials[0].attributes.color ??= "#abcdef";
        current.materials[0].attributes.opacity ??= 0.7;
      }
      // Force the consumer to use the returned draft version, rather than captured initial props.
      current.draft.version++;
    } else if (action === "navigate") {
      current.state = body.target;
    } else if (action === "material-selection") {
      current.state = "WORKBENCH";
    } else if (action === "mix-draft") {
      if (saveFails)
        return {
          ok: false,
          json: async () => ({ error: { code: "INTERNAL_ERROR", message: "保存暂时失败" } }),
        };
      current.draft = {
        ...current.draft,
        cupId: body.cupId,
        portions: body.portions,
        preferences: body.preferences,
        version: current.draft.version + 1,
      };
    } else if (action === "mix-proposals") {
      if (!current.materials[0].attributes.flavors?.length)
        return {
          ok: false,
          json: async () => ({ error: { code: "AI_NOT_AVAILABLE", message: "缺少风味" } }),
        };
      expect(body.draftVersion).toBe(current.draft.version);
      current.proposal = {
        id: "proposal",
        baseDraftVersion: current.draft.version,
        baseResultId: null,
        feedbackId: null,
        portions: [{ materialId: "manual-juice", amountMl: 100 }],
        reason: "测试建议",
        unusedReasons: {},
        unmetGoals: [],
        status: "pending",
      };
    } else if (action === "simulations") {
      expect(body.draftVersion).toBe(current.draft.version);
      expect(body.proposalId).toBe("proposal");
    }
    current.version++;
    return { ok: true, json: async () => ({ data: structuredClone(current) }) };
  });
  render(<VirtualSessionClient id="retry-session" />);
  return { commands, current: () => current };
}
async function editDraft() {
  fireEvent.change(await screen.findByRole("slider", { name: "测试果汁用量滑杆" }), {
    target: { value: "123" },
  });
  fireEvent.click(screen.getByRole("button", { name: /高杯/ }));
}

it.each([false, true])(
  "explicit AI retry enriches missing data after failure, flushes edits and uses fresh versions (partial: %s)",
  async (partial) => {
    const app = setup({ partial });
    await screen.findByText("临时服务不可用");
    await editDraft();
    fireEvent.click(screen.getByRole("button", { name: "AI 一键调饮" }));
    await waitFor(() =>
      expect(app.commands.map((c) => c.action)).toEqual([
        "estimate-attributes",
        "mix-draft",
        "estimate-attributes",
        "mix-proposals",
        "simulations",
      ]),
    );
    const estimates = app.commands.filter((c) => c.action === "estimate-attributes");
    expect(estimates[1].body.requestId).not.toBe(estimates[0].body.requestId);
    expect(app.current().draft).toMatchObject({
      cupId: "tall_400",
      portions: [{ materialId: "manual-juice", amountMl: 123 }],
      preferences: { sweetness: 2, acidity: 4, body: 3 },
    });
    expect(app.current().materials[0].attributes).toMatchObject({
      color: partial ? "#123456" : "#abcdef",
      opacity: partial ? 0 : 0.7,
      flavors: ["果香"],
    });
  },
);

it.each([{ alwaysFail: true }, { unknown: true }])(
  "failed or unknown enrichment stops before proposal and leaves manual edits usable: %j",
  async (options) => {
    const app = setup(options);
    await screen.findByText("临时服务不可用");
    await editDraft();
    fireEvent.click(screen.getByRole("button", { name: "AI 一键调饮" }));
    await waitFor(() =>
      expect(app.commands.filter((c) => c.action === "estimate-attributes")).toHaveLength(2),
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/重试.*手动|手动.*重试/),
    );
    expect(app.commands.map((c) => c.action)).toEqual([
      "estimate-attributes",
      "mix-draft",
      "estimate-attributes",
    ]);
    expect(screen.getByRole("slider", { name: "测试果汁用量滑杆" })).toHaveValue("123");
    expect(screen.getByRole("button", { name: "按配比调饮" })).toBeEnabled();
    // Rerendering and saving after an error must not create another automatic request.
    fireEvent.change(screen.getByRole("slider", { name: "测试果汁用量滑杆" }), {
      target: { value: "124" },
    });
    fireEvent.blur(screen.getByRole("slider", { name: "测试果汁用量滑杆" }));
    await waitFor(() => expect(screen.getByText("已保存")).toBeVisible());
    expect(app.commands.filter((c) => c.action === "estimate-attributes")).toHaveLength(2);
  },
);

it("complete known attributes need no enrichment before proposing", async () => {
  const app = setup({ complete: true });
  fireEvent.click(await screen.findByRole("button", { name: "AI 一键调饮" }));
  await waitFor(() =>
    expect(app.commands.map((c) => c.action)).toEqual(["mix-proposals", "simulations"]),
  );
});

it("failed draft flush stops the AI chain before enrichment and preserves the local edit", async () => {
  const app = setup({ saveFails: true });
  await screen.findByText("临时服务不可用");
  await editDraft();
  fireEvent.click(screen.getByRole("button", { name: "AI 一键调饮" }));
  await screen.findAllByText("保存暂时失败");
  expect(app.commands.map((c) => c.action)).toEqual(["estimate-attributes", "mix-draft"]);
  expect(screen.getByRole("slider", { name: "测试果汁用量滑杆" })).toHaveValue("123");
  expect(screen.getByRole("button", { name: /高杯/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "重试保存" })).toBeEnabled();
});

it("returning to the same materials does not repeat the automatic attribute request", async () => {
  const app = setup({ alwaysFail: true });
  await screen.findByText("临时服务不可用");
  fireEvent.click(screen.getByRole("button", { name: "返回" }));
  await screen.findByRole("heading", { name: "选择调饮材料" });
  fireEvent.click(screen.getByRole("button", { name: "仅使用我的饮品" }));
  await screen.findByRole("heading", { name: "调一杯，试试看" });
  expect(app.commands.map((command) => command.action)).toEqual([
    "estimate-attributes",
    "navigate",
    "material-selection",
  ]);
  expect(screen.getByRole("button", { name: "返回" })).toBeEnabled();
});
