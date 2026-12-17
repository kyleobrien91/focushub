// apps/worker/src/repositories/books.ts
import type { D1Database } from "@cloudflare/workers-types";
import type { Book, BookStatus } from "@focushub/shared/types";

export interface BookRow {
  id: number;
  title: string;
  author: string;
  why: string;
  synopsis: string | null;
  duration_hint: string;
  cover_url: string | null;
  status: BookStatus;
  selected_at: string | null;
}

export class BooksRepository {
  constructor(private db: D1Database) {}

  async findActive(): Promise<BookRow[]> {
    const { results } = await this.db.prepare(
      `SELECT id, title, author, why, synopsis, duration_hint, cover_url, status, selected_at
       FROM books WHERE status = 'active' ORDER BY id ASC`
    ).all<BookRow>();
    return results ?? [];
  }

  async findAll(): Promise<BookRow[]> {
    const { results } = await this.db.prepare(
      `SELECT id, title, author, why, synopsis, duration_hint, cover_url, status, selected_at
       FROM books ORDER BY status, id ASC`
    ).all<BookRow>();
    return results ?? [];
  }

  async updateStatus(id: number, status: BookStatus, selected_at: string | null): Promise<void> {
    await this.db.prepare("UPDATE books SET status = ?, selected_at = ? WHERE id = ?")
      .bind(status, selected_at, id).run();
  }

  async findNextQueued(excludeId?: number): Promise<{ id: number } | null> {
    let query = `SELECT id FROM books WHERE status = 'queued'`;
    const bindings: (string | number)[] = [];
    if (excludeId) {
      query += " AND id != ?";
      bindings.push(excludeId);
    }
    query += " ORDER BY COALESCE(selected_at, '1970-01-01') ASC, id ASC LIMIT 1";
    return this.db.prepare(query).bind(...bindings).first<{ id: number }>();
  }

  async countActive(): Promise<number> {
    const row = await this.db.prepare("SELECT COUNT(*) as cnt FROM books WHERE status = 'active'").first<{ cnt: number }>();
    return row?.cnt ?? 0;
  }

  async getQueuedCount(): Promise<number> {
    const row = await this.db.prepare("SELECT COUNT(*) as cnt FROM books WHERE status = 'queued'").first<{ cnt: number }>();
    return row?.cnt ?? 0;
  }
}