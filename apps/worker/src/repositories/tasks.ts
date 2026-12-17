// apps/worker/src/repositories/tasks.ts
import type { D1Database } from "@cloudflare/workers-types";
import type { Task, TaskBucket, TaskSource } from "@focushub/shared/types";

export interface TaskRow {
  id: number;
  title: string;
  bucket: TaskBucket;
  source: TaskSource;
  source_ref: string | null;
  done: number;
  created_at: string;
  completed_at: string | null;
}

export class TasksRepository {
  constructor(private db: D1Database) {}

  async findAll(limit = 200): Promise<TaskRow[]> {
    const { results } = await this.db.prepare(
      `SELECT id, title, bucket, source, source_ref, done, created_at, completed_at
       FROM tasks ORDER BY done ASC, id DESC LIMIT ?`
    ).bind(limit).all<TaskRow>();
    return results ?? [];
  }

  async findById(id: number): Promise<TaskRow | null> {
    return this.db.prepare("SELECT * FROM tasks WHERE id = ?").bind(id).first<TaskRow>();
  }

  async create(data: {
    title: string;
    bucket: TaskBucket;
    source: TaskSource;
    source_ref: string | null;
  }): Promise<TaskRow> {
    const result = await this.db.prepare(
      `INSERT INTO tasks (title, bucket, source, source_ref)
       VALUES (?, ?, ?, ?)
       RETURNING id, title, bucket, source, source_ref, done, created_at, completed_at`
    ).bind(data.title, data.bucket, data.source, data.source_ref).first<TaskRow>();
    if (!result) throw new Error("Failed to create task");
    return result;
  }

  async update(id: number, data: {
    title: string;
    bucket: TaskBucket;
    done: number;
    completed_at: string | null;
  }): Promise<TaskRow | null> {
    return this.db.prepare(
      `UPDATE tasks SET title = ?, bucket = ?, done = ?, completed_at = ? WHERE id = ?
       RETURNING id, title, bucket, source, source_ref, done, created_at, completed_at`
    ).bind(data.title, data.bucket, data.done, data.completed_at, id).first<TaskRow>();
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.prepare("DELETE FROM tasks WHERE id = ?").bind(id).run();
    return result.success;
  }

  async clearDone(): Promise<number> {
    const result = await this.db.prepare("DELETE FROM tasks WHERE done = 1").run();
    return result.meta.changes ?? 0;
  }

  async countActiveTop3(excludeId?: number): Promise<number> {
    let query = "SELECT COUNT(*) as cnt FROM tasks WHERE bucket = 'top3' AND done = 0";
    const bindings: (string | number)[] = [];
    if (excludeId) {
      query += " AND id != ?";
      bindings.push(excludeId);
    }
    const row = await this.db.prepare(query).bind(...bindings).first<{ cnt: number }>();
    return row?.cnt ?? 0;
  }
}