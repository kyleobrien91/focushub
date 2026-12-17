// apps/worker/src/repositories/links.ts
import type { D1Database } from "@cloudflare/workers-types";
import type { Link, LinkKind } from "@focushub/shared/types";

export interface LinkRow {
  id: number;
  label: string;
  url: string;
  kind: LinkKind;
  icon: string;
  category: string;
  sort_order: number;
  created_at: string;
}

export class LinksRepository {
  constructor(private db: D1Database) {}

  async findAll(): Promise<LinkRow[]> {
    const { results } = await this.db.prepare(
      `SELECT id, label, url, kind, icon, category, sort_order, created_at
       FROM links ORDER BY sort_order ASC, id ASC`
    ).all<LinkRow>();
    return results ?? [];
  }

  async create(data: {
    label: string;
    url: string;
    kind: LinkKind;
    icon: string;
    category: string;
  }): Promise<LinkRow> {
    const result = await this.db.prepare(
      `INSERT INTO links (label, url, kind, icon, category)
       VALUES (?, ?, ?, ?, ?)
       RETURNING id, label, url, kind, icon, category, sort_order, created_at`
    ).bind(data.label, data.url, data.kind, data.icon, data.category).first<LinkRow>();
    if (!result) throw new Error("Failed to create link");
    return result;
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.prepare("DELETE FROM links WHERE id = ?").bind(id).run();
    return result.success;
  }
}