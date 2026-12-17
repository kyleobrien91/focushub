import { z } from "zod";
import { authLoginSchema } from "@focushub/shared/validation";
import { loginHandler, logoutHandler, authStatusHandler, requireAuth } from "../middleware/auth.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

export function registerAuthRoutes(app: Hono<{ Bindings: Env }>) {
  app.get("/api/auth/status", authStatusHandler);
  app.post("/api/auth/login", async (c: Context<{ Bindings: Env }>) => {
    const body = await c.req.json();
    const parsed = authLoginSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "Invalid request" }, 400);
    return loginHandler(c);
  });
  app.post("/api/auth/logout", logoutHandler);
}