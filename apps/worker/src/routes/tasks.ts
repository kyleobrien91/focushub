import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { taskCreateSchema, taskUpdateSchema } from "@focushub/shared/validation";
import { TasksRepository } from "../repositories/tasks.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getRepo(c: Context<{ Bindings: Env }>) {
  return new TasksRepository(c.env.DB);
}

export function registerTasksRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/tasks*", requireAuth);
  app.use("/api/tasks", requireAuth);

  app.get("/api/tasks", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const tasks = await repo.findAll();
    return c.json({ tasks });
  });

  app.post("/api/tasks", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const body = await c.req.json();
    const parsed = taskCreateSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "Validation failed", details: parsed.error.flatten() }, 400);

    const { title, bucket, source, source_ref } = parsed.data;
    const finalBucket = bucket && ["top3", "inbox", "action"].includes(bucket) ? bucket : "inbox";
    const finalSource = source === "gmail" ? "gmail" : "manual";

    if (finalBucket === "top3") {
      const count = await repo.countActiveTop3();
      if (count >= 3) {
        return c.json({ error: "Today's Top 3 already has 3 active tasks. Complete or move one first!" }, 400);
      }
    }

    const task = await repo.create({ title, bucket: finalBucket, source: finalSource, source_ref: source_ref ?? null });
    return c.json({ task }, 201);
  });

  app.patch("/api/tasks/:id", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Invalid task ID" }, 400);

    const existing = await repo.findById(id);
    if (!existing) return c.json({ error: "Task not found" }, 404);

    const body = await c.req.json();
    const parsed = taskUpdateSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "Validation failed", details: parsed.error.flatten() }, 400);

    const nextTitle = parsed.data.title?.trim() ?? existing.title;
    if (!nextTitle) return c.json({ error: "Title cannot be empty" }, 400);

    const nextBucket = parsed.data.bucket && ["top3", "inbox", "action"].includes(parsed.data.bucket) ? parsed.data.bucket : existing.bucket;
    const nextDone = parsed.data.done !== undefined ? (parsed.data.done ? 1 : 0) : existing.done;

    if (nextBucket === "top3" && nextDone === 0 && (existing.bucket !== "top3" || existing.done === 1)) {
      const count = await repo.countActiveTop3(id);
      if (count >= 3) {
        return c.json({ error: "Today's Top 3 already has 3 active tasks. Complete or move one first!" }, 400);
      }
    }

    const completedAt = nextDone === 1 ? (existing.completed_at ?? new Date().toISOString()) : null;
    const updated = await repo.update(id, { title: nextTitle, bucket: nextBucket, done: nextDone, completed_at: completedAt });
    return c.json({ task: updated });
  });

  app.delete("/api/tasks/:id", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Invalid task ID" }, 400);
    await repo.delete(id);
    return c.json({ ok: true });
  });

  app.post("/api/tasks/clear-done", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    await repo.clearDone();
    return c.json({ ok: true });
  });
}