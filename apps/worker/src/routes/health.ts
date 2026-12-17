import { createRoute } from "@hono/zod-openapi";
import { z } from "zod";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

const HealthResponse = z.object({ ok: z.boolean(), timestamp: z.string() });

export const healthRoute = createRoute({
  method: "get",
  path: "/api/health",
  responses: { 200: { content: { "application/json": { schema: HealthResponse } } } }
});

export function registerHealthRoutes(app: Hono<{ Bindings: Env }>) {
  app.get("/api/health", (c: Context<{ Bindings: Env }>) => c.json({ ok: true, timestamp: new Date().toISOString() }));
}