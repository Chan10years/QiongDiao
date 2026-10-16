// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Workbench } from "@/components/virtual/workbench";
import { PortionControl } from "@/components/virtual/portion-control";
import {
  FLOW_VERSION,
  unknownAttributes,
  type Drink,
  type VirtualSession,
} from "@/src/domain/virtual/model";

// Exercise the real controls, capacity calculation, and scene.
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function fixture(): VirtualSession {
  const materials: Drink[] = ["甲饮品", "乙饮品"].map((name, index) => ({
    id: String(index),
    name,
    category: "mixer",
    source: "manual",
    catalogId: null,
    confirmed: true,
    liquid: true,
    alcohol: false,
    abv: 0,
    attributes: { ...unknownAttributes(), color: "#aaaaaa", opacity: 0.5, flavors: ["甜"] },
  }));
  return {
    id: "capacity-session",
    flowVersion: FLOW_VERSION,
    version: 1,
    state: "WORKBENCH",
    snapshotId: "snapshot",
    candidates: materials,
    confirmed: materials,
    materials,
    recommendationSetId: "recommendations",
    recommendations: [],
    draft: {
      cupId: "straight_300",
      portions: [
        { materialId: "0", amountMl: 220 },
        { materialId: "1", amountMl: 110 },
      ],
      preferences: null,
      version: 1,
      source: "manual",
      proposalId: null,
    },
    result: null,
    proposal: null,
    feedback: null,
    feedbackHistory: [],
    imageId: null,
  };
}

function mount(busy = false, execute = vi.fn(async () => fixture())) {
  const session = fixture();
  const run = vi.fn(async (operation: () => Promise<unknown>) => {
    await operation();
  });
  const view = render(<Workbench session={session} execute={execute} busy={busy} run={run} />);
  return { ...view, execute, run };
}

it("allows reducing one overflowing liquid while preserving the other liquid and cup", async () => {
  const { execute } = mount();
  const first = screen.getByRole("slider", { name: "甲饮品用量滑杆" });
  const second = screen.getByRole("slider", { name: "乙饮品用量滑杆" });
  const manual = screen.getByRole("button", { name: "按配比调饮" });
  expect(screen.getByText("超出杯容量 30 ml")).toBeInTheDocument();
  expect(first).toBeEnabled();
  expect(second).toBeEnabled();
  expect(manual).toBeDisabled();
  expect(screen.getByRole("button", { name: "确认注入甲饮品" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "确认注入乙饮品" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "确认注入甲饮品" }));
  expect(execute).not.toHaveBeenCalled();

  fireEvent.change(first, { target: { value: "200" } });
  expect(screen.getByText("超出杯容量 10 ml")).toBeInTheDocument();
  expect(manual).toBeDisabled();
  expect(second).toHaveValue("110");
  fireEvent.change(first, { target: { value: "190" } });
  expect(screen.queryByText(/超出杯容量/)).not.toBeInTheDocument();
  expect(first).toHaveValue("190");
  expect(second).toHaveValue("110");
  expect(screen.getByRole("button", { name: /直身杯\s*300 ml/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(manual).toBeEnabled();
  expect(screen.getByRole("button", { name: "确认注入甲饮品" })).toBeEnabled();
  fireEvent.blur(first);
  await waitFor(() =>
    expect(execute).toHaveBeenCalledWith("mix-draft", {
      cupId: "straight_300",
      portions: [
        { materialId: "0", amountMl: 190 },
        { materialId: "1", amountMl: 110 },
      ],
      preferences: null,
    }),
  );
});

it("keeps busy controls locked even when the overflowing mixture needs reducing", () => {
  mount(true);
  for (const slider of screen.getAllByRole("slider")) expect(slider).toBeDisabled();
  expect(screen.getByRole("button", { name: "确认注入甲饮品" })).toBeDisabled();
});

it("keeps conflicting controls locked after a failed overflowing draft save", async () => {
  const execute = vi.fn(async () => {
    throw Object.assign(new Error("版本冲突"), { code: "VERSION_CONFLICT" });
  });
  mount(false, execute);
  // Create an actual revision before saving; untouched drafts require no request.
  fireEvent.change(screen.getByRole("slider", { name: "甲饮品用量滑杆" }), {
    target: { value: "210" },
  });
  fireEvent.blur(screen.getByRole("slider", { name: "甲饮品用量滑杆" }));
  await screen.findByText("版本冲突");
  for (const slider of screen.getAllByRole("slider")) expect(slider).toBeDisabled();
  expect(screen.getByRole("button", { name: "确认注入甲饮品" })).toBeDisabled();
});

it("can disable confirmation independently from editing", () => {
  const session = fixture();
  const onConfirm = vi.fn();
  const onChange = vi.fn();
  render(
    <PortionControl
      drink={session.materials[0]}
      portion={session.draft.portions[0]}
      capacity={300}
      confirmDisabled
      onChange={onChange}
      onSave={() => {}}
      onConfirm={onConfirm}
    />,
  );
  const slider = screen.getByRole("slider");
  expect(slider).toBeEnabled();
  expect(screen.getByRole("button", { name: "确认注入甲饮品" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button"));
  expect(onConfirm).not.toHaveBeenCalled();
  fireEvent.change(slider, { target: { value: "190" } });
  expect(onChange).toHaveBeenCalledWith(190);
});

it.each([{ disabled: true }, { confirmed: true }])(
  "retains editing and injection locks for %o",
  (lock) => {
    const session = fixture();
    render(
      <PortionControl
        drink={session.materials[0]}
        portion={session.draft.portions[0]}
        capacity={300}
        onChange={() => {}}
        onSave={() => {}}
        onConfirm={() => {}}
        {...lock}
      />,
    );
    expect(screen.getByRole("slider")).toBeDisabled();
    expect(screen.getByRole("button")).toBeDisabled();
  },
);

it("keeps every slider locked while an individual injection is playing", async () => {
  const session = fixture();
  session.draft.portions[0].amountMl = 190;
  const execute = vi.fn(async () => session);
  const originalMatrix = Object.getOwnPropertyDescriptor(SVGSVGElement.prototype, "getScreenCTM");
  Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", {
    configurable: true,
    value: () => ({ d: 1, f: 0 }),
  });
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  try {
    render(
      <Workbench
        session={session}
        execute={execute}
        busy={false}
        run={async (operation) => {
          await operation();
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "确认注入甲饮品" }));
    await waitFor(() =>
      expect(screen.getByRole("slider", { name: "甲饮品用量滑杆" })).toBeDisabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "展开操作面板" }));
    for (const slider of screen.getAllByRole("slider")) expect(slider).toBeDisabled();
    expect(execute).not.toHaveBeenCalled();
  } finally {
    cleanup();
    if (originalMatrix)
      Object.defineProperty(SVGSVGElement.prototype, "getScreenCTM", originalMatrix);
    else Reflect.deleteProperty(SVGSVGElement.prototype, "getScreenCTM");
  }
});
