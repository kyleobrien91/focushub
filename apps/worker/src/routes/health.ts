import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

export function registerHealthRoutes(app: Hono<{ Bindings: Env }>) {
  app.get("/api/health", (c: Context<{ Bindings: Env }>) => c.json({ ok: true, timestamp: new Date().toISOString() }));
}