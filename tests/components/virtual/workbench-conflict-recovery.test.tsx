// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { VirtualSessionClient } from "@/components/virtual/session-client";
import {
  FLOW_VERSION,
  unknownAttributes,
  type Drink,
  type VirtualSession,
} from "@/src/domain/virtual/model";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/virtual/cup-transition", () => ({ CupTransition: () => <div /> }));

function session(ids = ["a", "b"], version = 1): VirtualSession {
  const materials: Drink[] = ids.map((id) => ({
    id,
    name: `饮品${id}`,
    category: "mixer",
    source: "manual",
    catalogId: null,
    confirmed: true,
    liquid: true,
    alcohol: false,
    abv: 0,
    attributes: { ...unknownAttributes(), color: "#eeeeee", opacity: 0.5, flavors: ["甜"] },
  }));
  return {
    id: "conflict-session",
    flowVersion: FLOW_VERSION,
    version,
    state: "WORKBENCH",
    snapshotId: "snapshot",
    candidates: materials,
    confirmed: materials,
    materials,
    recommendationSetId: "recommendations",
    recommendations: [],
    draft: {
      cupId: "straight_300",
      portions: ids.map((materialId, i) => ({ materialId, amountMl: 50 + i * 10 })),
      preferences: null,
      version,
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
let server: VirtualSession;
let posts: Record<string, unknown>[];
let conflictCode = "VERSION_CONFLICT";
let failRefresh = false;
beforeEach(() => {
  server = session();
  posts = [];
  conflictCode = "VERSION_CONFLICT";
  failRefresh = false;
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
    if (!init?.method) {
      if (failRefresh && posts.length) {
        failRefresh = false;
        throw new Error("刷新暂时断网");
      }
      return Response.json({ data: structuredClone(server) });
    }
    const payload = JSON.parse(String(init.body));
    posts.push(payload);
    if (payload.expectedVersion !== server.version || conflictCode === "PROPOSAL_STALE")
      return Response.json(
        { error: { code: conflictCode, message: "其他页面已更新此配方" } },
        { status: 409 },
      );
    server = {
      ...server,
      version: server.version + 1,
      draft: {
        ...server.draft,
        cupId: payload.cupId,
        portions: payload.portions,
        preferences: payload.preferences,
        version: server.draft.version + 1,
      },
    };
    return Response.json({ data: structuredClone(server) });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});
async function conflict(latest: VirtualSession) {
  render(<VirtualSessionClient id="conflict-session" />);
  const slider = await screen.findByRole("slider", { name: "饮品a用量滑杆" });
  server = latest;
  fireEvent.change(slider, { target: { value: "130" } });
  fireEvent.blur(slider);
  await screen.findByRole("button", { name: "采用服务器内容" });
}

it("keeps the original editable draft visible when the server replaces a material, then explicitly adopts server content", async () => {
  const latest = session(["a", "c"], 2);
  await conflict(latest);
  expect(screen.getByRole("slider", { name: "饮品a用量滑杆" })).toHaveValue("130");
  expect(screen.getByRole("slider", { name: "饮品b用量滑杆" })).toHaveValue("60");
  expect(screen.queryByRole("slider", { name: "饮品c用量滑杆" })).not.toBeInTheDocument();
  expect(screen.getByText(/^本地草稿已保留：/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "采用服务器内容" }));
  expect(await screen.findByRole("slider", { name: "饮品c用量滑杆" })).toHaveValue("60");
  expect(screen.getByRole("slider", { name: "饮品a用量滑杆" })).toHaveValue("50");
  expect(posts).toHaveLength(1);
});

it("reapplies only changed local fields by ID and keeps server-added material amounts", async () => {
  const latest = session(["a", "c"], 2);
  latest.draft.portions = [
    { materialId: "a", amountMl: 90 },
    { materialId: "c", amountMl: 30 },
  ];
  await conflict(latest);
  expect(screen.getByText(/饮品b.*60 ml.*不会重新加入/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "将保留的本地编辑重新应用" }));
  await waitFor(() =>
    expect(server.draft.portions).toEqual([
      { materialId: "a", amountMl: 130 },
      { materialId: "c", amountMl: 30 },
    ]),
  );
  expect(screen.getByRole("slider", { name: "饮品c用量滑杆" })).toHaveValue("30");
  expect(posts[1].expectedVersion).toBe(2);
});

it("preserves untouched newer server amounts in unchanged-material conflicts", async () => {
  const latest = session(["a", "b"], 2);
  latest.draft.portions[1].amountMl = 110;
  await conflict(latest);
  fireEvent.click(screen.getByRole("button", { name: "将保留的本地编辑重新应用" }));
  await waitFor(() =>
    expect(server.draft.portions).toEqual([
      { materialId: "a", amountMl: 130 },
      { materialId: "b", amountMl: 110 },
    ]),
  );
});

it("keeps local edits through a second conflict during explicit reapply", async () => {
  await conflict(session(["a", "c"], 2));
  server = session(["a", "d"], 3);
  fireEvent.click(screen.getByRole("button", { name: "将保留的本地编辑重新应用" }));
  await waitFor(() => expect(posts).toHaveLength(2));
  await waitFor(() => expect(screen.getByRole("button", { name: "采用服务器内容" })).toBeEnabled());
  expect(screen.getByRole("slider", { name: "饮品a用量滑杆" })).toHaveValue("130");
  fireEvent.click(screen.getByRole("button", { name: "采用服务器内容" }));
  expect(await screen.findByRole("slider", { name: "饮品d用量滑杆" })).toBeVisible();
  expect(posts).toHaveLength(2);
});

it("retains the original draft after a server state change and blocks writing outside WORKBENCH", async () => {
  const latest = session(["a", "c"], 2);
  latest.state = "CONFIRM";
  await conflict(latest);
  expect(screen.getByRole("slider", { name: "饮品a用量滑杆" })).toHaveValue("130");
  expect(screen.getByRole("button", { name: "将保留的本地编辑重新应用" })).toBeDisabled();
  expect(screen.getByText(/服务器已离开调饮台/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "采用服务器内容" }));
  await waitFor(() =>
    expect(screen.queryByRole("heading", { name: "调一杯，试试看" })).not.toBeInTheDocument(),
  );
  expect(posts).toHaveLength(1);
});

it("surfaces proposal conflicts outside autosave without receiving incompatible server materials", async () => {
  render(<VirtualSessionClient id="conflict-session" />);
  const ai = await screen.findByRole("button", { name: /^AI 一键调饮$/ });
  conflictCode = "PROPOSAL_STALE";
  server = session(["a", "c"], 2);
  fireEvent.click(ai);
  await screen.findByRole("button", { name: "采用服务器内容" });
  expect(screen.getByRole("slider", { name: "饮品b用量滑杆" })).toHaveValue("60");
  expect(screen.getByRole("button", { name: "按配比调饮" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "采用服务器内容" }));
  expect(await screen.findByRole("slider", { name: "饮品c用量滑杆" })).toBeVisible();
  expect(posts).toHaveLength(1);
});

it("can fetch recovery content again when the first conflict refresh fails", async () => {
  render(<VirtualSessionClient id="conflict-session" />);
  const slider = await screen.findByRole("slider", { name: "饮品a用量滑杆" });
  server = session(["a", "c"], 2);
  failRefresh = true;
  fireEvent.change(slider, { target: { value: "130" } });
  fireEvent.blur(slider);
  const refresh = await screen.findByRole("button", { name: "重新获取服务器内容" });
  expect(screen.getByRole("slider", { name: "饮品a用量滑杆" })).toHaveValue("130");
  fireEvent.click(refresh);
  await waitFor(() => expect(screen.getByRole("button", { name: "采用服务器内容" })).toBeEnabled());
  fireEvent.click(screen.getByRole("button", { name: "采用服务器内容" }));
  expect(await screen.findByRole("slider", { name: "饮品c用量滑杆" })).toBeVisible();
  expect(posts).toHaveLength(1);
});

it("keeps the newest local revision when another edit arrives during a conflicting save", async () => {
  const originalFetch = fetch;
  let release!: () => void;
  let announce!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  const started = new Promise<void>((resolve) => {
    announce = resolve;
  });
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method && posts.length === 0) {
      announce();
      await blocked;
    }
    return originalFetch(url, init);
  });
  render(<VirtualSessionClient id="conflict-session" />);
  const slider = await screen.findByRole("slider", { name: "饮品a用量滑杆" });
  server = session(["a", "c"], 2);
  fireEvent.change(slider, { target: { value: "80" } });
  fireEvent.blur(slider);
  await started;
  fireEvent.change(slider, { target: { value: "130" } });
  release();
  await screen.findByRole("button", { name: "采用服务器内容" });
  expect(screen.getByRole("slider", { name: "饮品a用量滑杆" })).toHaveValue("130");
  expect(server.draft.portions[0].amountMl).toBe(50);
  fireEvent.click(screen.getByRole("button", { name: "将保留的本地编辑重新应用" }));
  await waitFor(() => expect(server.draft.portions[0].amountMl).toBe(130));
  expect(posts).toHaveLength(2);
});
