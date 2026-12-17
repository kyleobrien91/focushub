import { describe, it, expect, vi } from "vitest";
import type { Context } from "hono";
import type { Env } from "../types/env.js";
import { requireAuth, loginHandler, authStatusHandler } from "./auth.js";
import { sha256Hex } from "../utils/crypto.js";

describe("auth middleware", () => {
  it("sha256Hex produces consistent hash", async () => {
    const hash1 = await sha256Hex("test");
    const hash2 = await sha256Hex("test");
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64);
  });

  it("requireAuth allows when no PIN configured", async () => {
    const c = createMockContext({ DASHBOARD_PIN: undefined });
    let called = false;
    await requireAuth(c, async () => { called = true; });
    expect(called).toBe(true);
  });

  it("requireAuth rejects invalid cookie", async () => {
    const c = createMockContext({ DASHBOARD_PIN: "1234" }, { "adhd_dash_session": "wrong" });
    const result = await requireAuth(c, async () => {});
    expect(result).toBeInstanceOf(Response);
    expect(result.status).toBe(401);
  });

  it("requireAuth allows valid cookie", async () => {
    const pin = "1234";
    const token = await sha256Hex(`adhd-dash:${pin}`);
    const c = createMockContext({ DASHBOARD_PIN: pin }, { "adhd_dash_session": token });
    let called = false;
    const result = await requireAuth(c, async () => { called = true; });
    expect(called).toBe(true);
    expect(result).toBeUndefined();
  });

  it("loginHandler returns ok when no PIN configured", async () => {
    const c = createMockContext({ DASHBOARD_PIN: undefined }, {});
    const result = await loginHandler(c);
    expect(result).toBeInstanceOf(Response);
    expect(result.status).toBe(200);
  });

  it("loginHandler rejects invalid PIN", async () => {
    const c = createMockContext({ DASHBOARD_PIN: "1234" }, {});
    c.req.json = vi.fn().mockResolvedValue({ pin: "wrong" });
    const result = await loginHandler(c);
    expect(result).toBeInstanceOf(Response);
    expect(result.status).toBe(401);
  });

  it("authStatusHandler returns no auth required when no PIN", async () => {
    const c = createMockContext({ DASHBOARD_PIN: undefined }, {});
    const result = await authStatusHandler(c);
    expect(result).toBeInstanceOf(Response);
    expect(result.status).toBe(200);
  });
});

function createMockContext(env: Partial<Env>, cookies: Record<string, string> = {}): Context<{ Bindings: Env }> {
  const cookieHeader = Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
  
  const headers = new Headers();
  if (cookieHeader) {
    headers.set("cookie", cookieHeader);
  }
  
  return {
    env,
    req: { 
      cookie: (name: string) => cookies[name],
      json: vi.fn(),
      header: (name: string) => name.toLowerCase() === "cookie" ? cookieHeader : undefined,
      headers,
      raw: { headers }
    },
    res: new Response(),
    set: vi.fn(),
    json: vi.fn((data, status) => new Response(JSON.stringify(data), { status })),
    get: vi.fn(),
    setCookie: vi.fn(),
    deleteCookie: vi.fn(),
    header: vi.fn()
  } as unknown as Context<{ Bindings: Env }>;
}