import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Hono } from "hono";
import { registerTasksRoutes } from "./tasks.js";
import type { Env } from "../types/env.js";

describe("Tasks routes", () => {
  let app: any;
  let mf: any;
  let env: Env;

  beforeEach(async () => {
    const { Miniflare } = await import("miniflare");
    mf = new Miniflare({
      modules: true,
      script: `export default { fetch() { return new Response("ok") } }`,
      d1Databases: { DB: "test-db" },
      compatibilityDate: "2026-12-16",
    });
    const db = await mf.getD1Database("DB");
    await db.exec(`
      CREATE TABLE tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, bucket TEXT NOT NULL DEFAULT 'inbox', source TEXT NOT NULL DEFAULT 'manual', source_ref TEXT, done INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), completed_at TEXT);
    `);
    app = new Hono<{ Bindings: Env }>();
    env = { DB: db };
    registerTasksRoutes(app);
  });

  afterEach(async () => {
    await mf.dispose();
  });

  const makeRequest = (path: string, init?: RequestInit) => app.request(path, init, env);

  it("GET /api/tasks returns empty list initially", async () => {
    const res = await makeRequest("/api/tasks");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.tasks).toEqual([]);
  });

  it("POST /api/tasks creates a task", async () => {
    const res = await makeRequest("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Test task", bucket: "inbox" }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.task.title).toBe("Test task");
    expect(data.task.bucket).toBe("inbox");
  });

  it("POST /api/tasks rejects empty title", async () => {
    const res = await makeRequest("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "" }) });
    expect(res.status).toBe(400);
  });
});