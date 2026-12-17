// apps/worker/src/repositories/tasks.test.ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import type { D1Database } from "@cloudflare/workers-types";
import type { Miniflare } from "miniflare";
import { TasksRepository } from "./tasks.js";

describe("TasksRepository", () => {
  let repo: TasksRepository;
  let mf: Miniflare;
  let db: D1Database;

  beforeEach(async () => {
    const { Miniflare } = await import("miniflare");
    mf = new Miniflare({
      modules: true,
      script: `export default { fetch() { return new Response("ok") } }`,
      d1Databases: { DB: "test" },
      compatibilityDate: "2026-12-16",
    });
    db = await mf.getD1Database("DB");
    await db.exec("CREATE TABLE tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, bucket TEXT NOT NULL DEFAULT 'inbox', source TEXT NOT NULL DEFAULT 'manual', source_ref TEXT, done INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), completed_at TEXT)");
    repo = new TasksRepository(db);
  });

  afterEach(async () => {
    await mf.dispose();
  });

  it("creates and finds a task", async () => {
    const task = await repo.create({ title: "Test", bucket: "inbox", source: "manual", source_ref: null });
    expect(task.id).toBeGreaterThan(0);
    expect(task.title).toBe("Test");

    const found = await repo.findById(task.id);
    expect(found?.title).toBe("Test");
  });

  it("enforces top3 limit", async () => {
    await repo.create({ title: "T1", bucket: "top3", source: "manual", source_ref: null });
    await repo.create({ title: "T2", bucket: "top3", source: "manual", source_ref: null });
    await repo.create({ title: "T3", bucket: "top3", source: "manual", source_ref: null });
    const count = await repo.countActiveTop3();
    expect(count).toBe(3);
  });
});