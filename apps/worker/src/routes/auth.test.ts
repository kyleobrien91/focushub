import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Hono } from "hono";
import { registerAuthRoutes } from "./auth.js";
import type { Env } from "../types/env.js";
import type { D1Database } from "@cloudflare/workers-types";
import type { Miniflare } from "miniflare";

describe("Auth routes", () => {
  let app: Hono<{ Bindings: Env }>;
  let mf: Miniflare;
  let db: D1Database;
  let env: Env;
  let envNoPin: Env;

  beforeEach(async () => {
    const { Miniflare } = await import("miniflare");
    mf = new Miniflare({
      modules: true,
      script: `export default { fetch() { return new Response("ok") } }`,
      d1Databases: { DB: "test" },
      compatibilityDate: "2026-12-16",
    });
    db = await mf.getD1Database("DB");
    app = new Hono<{ Bindings: Env }>();
    env = { DB: db, DASHBOARD_PIN: "1234", GMAIL_BRIDGE_URL: "", GMAIL_BRIDGE_TOKEN: "" };
    envNoPin = { DB: db, DASHBOARD_PIN: "", GMAIL_BRIDGE_URL: "", GMAIL_BRIDGE_TOKEN: "" };
    registerAuthRoutes(app);
  });

  afterEach(async () => {
    await mf.dispose();
  });

  const makeRequest = (path: string, init?: RequestInit, envOverride?: Env) => app.request(path, init, envOverride ?? env);

  it("GET /api/auth/status returns status when no PIN set", async () => {
    const res = await makeRequest("/api/auth/status", {}, envNoPin);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.authenticated).toBe(true);
    expect(data.authRequired).toBe(false);
  });

  it("GET /api/auth/status returns authRequired when PIN is set", async () => {
    const res = await makeRequest("/api/auth/status");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.authRequired).toBe(true);
    expect(data.authenticated).toBe(false);
  });

  it("POST /api/auth/login returns 401 for invalid pin", async () => {
    const res = await makeRequest("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "wrong" })
    });
    expect(res.status).toBe(401);
  });

  it("POST /api/auth/login returns 200 for correct pin", async () => {
    const res = await makeRequest("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "1234" })
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });

  it("POST /api/auth/login rejects empty pin", async () => {
    const res = await makeRequest("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: "" })
    });
    expect(res.status).toBe(400);
  });

  it("POST /api/auth/logout clears cookie", async () => {
    const res = await makeRequest("/api/auth/logout", { method: "POST" });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });
});