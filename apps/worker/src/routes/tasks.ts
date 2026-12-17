import { requireAuth } from "../middleware/auth.js";
import { taskCreateSchema, taskUpdateSchema } from "@focushub/shared/validation";
import { TasksRepository } from "../repositories/tasks.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getRepo(c: Context<{ Bindings: Env }>) {
  return new TasksRepository(c.env.DB);
}

const VALID_BUCKETS = new Set(["top3", "inbox", "action"]);
const TOP3_LIMIT_ERROR = "Today's Top 3 already has 3 active tasks. Complete or move one first!";

function normalizeBucket(bucket: string | undefined, fallback: "top3" | "inbox" | "action"): "top3" | "inbox" | "action" {
  return bucket && VALID_BUCKETS.has(bucket) ? (bucket as "top3" | "inbox" | "action") : fallback;
}

async function hasTop3Capacity(repo: TasksRepository, excludeId?: number): Promise<boolean> {
  const count = await repo.countActiveTop3(excludeId);
  return count < 3;
}

async function listTasksHandler(c: Context<{ Bindings: Env }>) {
  const tasks = await getRepo(c).findAll();
  return c.json({ tasks });
}

async function createTaskHandler(c: Context<{ Bindings: Env }>) {
  const repo = getRepo(c);
  const body = await c.req.json();
  const parsed = taskCreateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Validation failed", details: parsed.error.flatten() }, 400);
  }

  const { title, bucket, source, source_ref } = parsed.data;
  const finalBucket = normalizeBucket(bucket, "inbox");
  const finalSource = source === "gmail" ? "gmail" : "manual";

  if (finalBucket === "top3" && !(await hasTop3Capacity(repo))) {
    return c.json({ error: TOP3_LIMIT_ERROR }, 400);
  }

  const task = await repo.create({ title, bucket: finalBucket, source: finalSource, source_ref: source_ref ?? null });
  return c.json({ task }, 201);
}

async function updateTaskHandler(c: Context<{ Bindings: Env }>) {
  const repo = getRepo(c);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid task ID" }, 400);
  }

  const existing = await repo.findById(id);
  if (!existing) {
    return c.json({ error: "Task not found" }, 404);
  }

  const parsed = taskUpdateSchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: "Validation failed", details: parsed.error.flatten() }, 400);
  }

  const nextTitle = parsed.data.title?.trim() ?? existing.title;
  if (!nextTitle) {
    return c.json({ error: "Title cannot be empty" }, 400);
  }

  const nextBucket = normalizeBucket(parsed.data.bucket, existing.bucket);
  const nextDone = parsed.data.done !== undefined ? (parsed.data.done ? 1 : 0) : existing.done;
  const needsTop3Slot = nextBucket === "top3" && nextDone === 0 && (existing.bucket !== "top3" || existing.done === 1);

  if (needsTop3Slot && !(await hasTop3Capacity(repo, id))) {
    return c.json({ error: TOP3_LIMIT_ERROR }, 400);
  }

  const completedAt = nextDone === 1 ? (existing.completed_at ?? new Date().toISOString()) : null;
  const updated = await repo.update(id, { title: nextTitle, bucket: nextBucket, done: nextDone, completed_at: completedAt });
  return c.json({ task: updated });
}

async function deleteTaskHandler(c: Context<{ Bindings: Env }>) {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid task ID" }, 400);
  }
  await getRepo(c).delete(id);
  return c.json({ ok: true });
}

async function clearDoneTasksHandler(c: Context<{ Bindings: Env }>) {
  await getRepo(c).clearDone();
  return c.json({ ok: true });
}

export function registerTasksRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/tasks*", requireAuth);
  app.use("/api/tasks", requireAuth);
  app.get("/api/tasks", listTasksHandler);
  app.post("/api/tasks", createTaskHandler);
  app.patch("/api/tasks/:id", updateTaskHandler);
  app.delete("/api/tasks/:id", deleteTaskHandler);
  app.post("/api/tasks/clear-done", clearDoneTasksHandler);
}