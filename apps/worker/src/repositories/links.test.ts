// apps/worker/src/repositories/links.test.ts
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Miniflare } from "miniflare";
import type { D1Database } from "@cloudflare/workers-types";
import { LinksRepository } from "./links.js";

describe("LinksRepository", () => {
  let repo: LinksRepository;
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
    await db.exec("CREATE TABLE links (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL, url TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'web', icon TEXT NOT NULL DEFAULT '🔗', category TEXT NOT NULL DEFAULT 'Quick Links', sort_order INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')))");
    repo = new LinksRepository(db);
  });

  afterEach(async () => {
    await mf.dispose();
  });

  it("creates and finds all links", async () => {
    const link1 = await repo.create({ label: "Link 1", url: "https://example.com", kind: "web", icon: "🔗", category: "Test" });
    const link2 = await repo.create({ label: "Link 2", url: "psrun://test", kind: "psrun", icon: "⚡", category: "Test" });

    expect(link1.id).toBeGreaterThan(0);
    expect(link2.id).toBeGreaterThan(0);
    expect(link1.label).toBe("Link 1");
    expect(link2.label).toBe("Link 2");

    const all = await repo.findAll();
    expect(all).toHaveLength(2);
    expect(all[0].label).toBe("Link 1");
    expect(all[1].label).toBe("Link 2");
  });

  it("deletes a link", async () => {
    const link = await repo.create({ label: "To Delete", url: "https://example.com", kind: "web", icon: "🔗", category: "Test" });
    const deleted = await repo.delete(link.id);
    expect(deleted).toBe(true);

    const all = await repo.findAll();
    expect(all).toHaveLength(0);
  });
});