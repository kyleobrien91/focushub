import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Hono } from "hono";
import { registerLinksRoutes } from "./links.js";
import type { Env } from "../types/env.js";
import type { LinkRow } from "../repositories/links.js";
import type { Miniflare } from "miniflare";

describe("Links routes", () => {
  let app: Hono<{ Bindings: Env }>;
  let mf: Miniflare;
  let env: Env;

  beforeEach(async () => {
    const { Miniflare } = await import("miniflare");
    mf = new Miniflare({
      modules: true,
      script: `export default { fetch() { return new Response("ok") } }`,
      d1Databases: { DB: "test" },
      compatibilityDate: "2026-12-16",
    });
    const db = await mf.getD1Database("DB");
    await db.exec("CREATE TABLE links (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL, url TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'web', icon TEXT NOT NULL DEFAULT '??', category TEXT NOT NULL DEFAULT 'Quick Links', sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))");
    app = new Hono<{ Bindings: Env }>();
    env = { DB: db, DASHBOARD_PIN: "", GMAIL_BRIDGE_URL: "", GMAIL_BRIDGE_TOKEN: "" };
    registerLinksRoutes(app);
  });

  afterEach(async () => {
    await mf.dispose();
  });

  const makeRequest = (path: string, init?: RequestInit) => app.request(path, init, env);

  it("GET /api/links returns empty list initially", async () => {
    const res = await makeRequest("/api/links");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.links).toEqual([]);
  });

  it("POST /api/links creates a link", async () => {
    const res = await makeRequest("/api/links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: "Test Link", url: "https://example.com" }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.link.label).toBe("Test Link");
    expect(data.link.url).toBe("https://example.com");
    expect(data.link.kind).toBe("web");
  });

  it("POST /api/links creates a psrun link with normalized URL", async () => {
    const res = await makeRequest("/api/links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: "PSRun", url: "my-script", kind: "psrun" }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.link.kind).toBe("psrun");
    expect(data.link.url).toBe("psrun://my-script");
  });

  it("POST /api/links rejects invalid URL", async () => {
    const res = await makeRequest("/api/links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: "Test", url: "not-a-url" }) });
    expect(res.status).toBe(400);
  });

  it("DELETE /api/links/:id deletes a link", async () => {
    const createRes = await makeRequest("/api/links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: "To Delete", url: "https://example.com" }) });
    const { link } = await createRes.json();

    const res = await makeRequest(`/api/links/${link.id}`, { method: "DELETE" });
    expect(res.status).toBe(200);

    const getRes = await makeRequest("/api/links");
    const { links } = await getRes.json();
    expect(links.find((l: LinkRow) => l.id === link.id)).toBeUndefined();
  });
});