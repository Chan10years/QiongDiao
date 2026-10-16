import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";
const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST } from "@/app/api/virtual/sessions/[sessionId]/[action]/route";
let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
});
afterEach(() => fixture.close());
it.each([
  "toString",
  "constructor",
  "__proto__",
  "does-not-exist",
  "taste-feedback",
  "taste-proposals",
  "accept-taste",
])("returns 404 for unsupported action %s without reserving a request", async (action) => {
  const requestId = randomUUID();
  const response = await POST(jsonRequest({ requestId, expectedVersion: 0 }), {
    params: Promise.resolve({ sessionId: fixture.session.id, action }),
  });
  expect(response.status).toBe(404);
  expect(fixture.repository.get(fixture.session.id)).toEqual(fixture.session);
  expect(
    fixture.db.sqlite.prepare("SELECT * FROM virtual_requests WHERE request_id=?").get(requestId),
  ).toBeUndefined();
});
it("rejects malformed JSON with 400 without changing the session", async () => {
  const response = await POST(new Request("http://localhost/api", { method: "POST", body: "{" }), {
    params: Promise.resolve({ sessionId: fixture.session.id, action: "manual" }),
  });
  expect(response.status).toBe(400);
  expect(fixture.repository.get(fixture.session.id)).toEqual(fixture.session);
});
