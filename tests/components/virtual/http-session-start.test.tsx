// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { VirtualSessionClient } from "@/components/virtual/session-client";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

it("starts on HTTP without randomUUID and reuses the request ID after a network failure", async () => {
  vi.stubGlobal("crypto", { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) });
  const requests: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url === "/api/virtual/experiences")
      return Response.json({ data: { id: "123e4567-e89b-42d3-a456-426614174000" } });
    requests.push(JSON.parse(String(init.body)).requestId);
    throw new Error("测试网络中断");
  });
  render(<VirtualSessionClient />);
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("测试网络中断"));
  await userEvent.setup().click(screen.getByRole("button", { name: "重试" }));
  await waitFor(() => expect(requests).toHaveLength(2));
  expect(requests[0]).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(requests[1]).toBe(requests[0]);
});
