// apps/worker/src/repositories/books.test.ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Miniflare } from "miniflare";
import type { D1Database } from "@cloudflare/workers-types";
import { BooksRepository } from "./books.js";

describe("BooksRepository", () => {
  let repo: BooksRepository;
  let mf: Miniflare;
  let db: D1Database;

  beforeEach(async () => {
    mf = new Miniflare({
      modules: true,
      script: `export default { fetch() { return new Response("ok") } }`,
      d1Databases: { DB: "test" },
      compatibilityDate: "2026-12-16",
    });
    db = await mf.getD1Database("DB");
    await db.exec("CREATE TABLE books (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, author TEXT NOT NULL, why TEXT NOT NULL, synopsis TEXT, duration_hint TEXT NOT NULL, cover_url TEXT, status TEXT NOT NULL DEFAULT 'queued', selected_at TEXT)");
    repo = new BooksRepository(db);
  });

  afterEach(async () => {
    await mf.dispose();
  });

  it("finds active books", async () => {
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Active Book', 'Author', 'Why', 'Synopsis', '5h', 'cover.jpg', 'active', datetime('now'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued Book', 'Author', 'Why', 'Synopsis', '3h', 'cover.jpg', 'queued', NULL)");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Read Book', 'Author', 'Why', 'Synopsis', '4h', 'cover.jpg', 'read', datetime('now'))");

    const active = await repo.findActive();
    expect(active).toHaveLength(1);
    expect(active[0].title).toBe("Active Book");
    expect(active[0].status).toBe("active");
  });

  it("finds all books", async () => {
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Active Book', 'Author', 'Why', 'Synopsis', '5h', 'cover.jpg', 'active', datetime('now'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued Book', 'Author', 'Why', 'Synopsis', '3h', 'cover.jpg', 'queued', NULL)");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Read Book', 'Author', 'Why', 'Synopsis', '4h', 'cover.jpg', 'read', datetime('now'))");

    const all = await repo.findAll();
    expect(all).toHaveLength(3);
  });

  it("updates book status", async () => {
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Test Book', 'Author', 'Why', 'Synopsis', '5h', 'cover.jpg', 'queued', NULL)");

    const row = await db.prepare("SELECT id FROM books WHERE title = 'Test Book'").first<{ id: number }>();
    expect(row).not.toBeNull();

    await repo.updateStatus(row!.id, "active", new Date().toISOString());

    const updated = await db.prepare("SELECT status, selected_at FROM books WHERE id = ?").bind(row!.id).first<{ status: string; selected_at: string }>();
    expect(updated?.status).toBe("active");
    expect(updated?.selected_at).not.toBeNull();
  });

  it("finds next queued book", async () => {
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued 1', 'Author', 'Why', 'Synopsis', '5h', 'cover.jpg', 'queued', datetime('now'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued 2', 'Author', 'Why', 'Synopsis', '3h', 'cover.jpg', 'queued', datetime('now', '-1 day'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Active', 'Author', 'Why', 'Synopsis', '4h', 'cover.jpg', 'active', datetime('now'))");

    const next = await repo.findNextQueued();
    expect(next).not.toBeNull();
    const check = await db.prepare("SELECT title FROM books WHERE id = ?").bind(next!.id).first<{ title: string }>();
    expect(check?.title).toBe("Queued 2");
  });

  it("counts active books", async () => {
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Active 1', 'Author', 'Why', 'Synopsis', '5h', 'cover.jpg', 'active', datetime('now'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Active 2', 'Author', 'Why', 'Synopsis', '3h', 'cover.jpg', 'active', datetime('now'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued', 'Author', 'Why', 'Synopsis', '4h', 'cover.jpg', 'queued', NULL)");

    const count = await repo.countActive();
    expect(count).toBe(2);
  });

  it("gets queued count", async () => {
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Active', 'Author', 'Why', 'Synopsis', '5h', 'cover.jpg', 'active', datetime('now'))");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued 1', 'Author', 'Why', 'Synopsis', '3h', 'cover.jpg', 'queued', NULL)");
    await db.exec("INSERT INTO books (title, author, why, synopsis, duration_hint, cover_url, status, selected_at) VALUES ('Queued 2', 'Author', 'Why', 'Synopsis', '4h', 'cover.jpg', 'queued', NULL)");

    const count = await repo.getQueuedCount();
    expect(count).toBe(2);
  });
});