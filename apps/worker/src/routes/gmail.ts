import { requireAuth } from "../middleware/auth.js";
import { GmailBridgeClient } from "../services/gmail-bridge.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getBridge(c: Context<{ Bindings: Env }>) {
  return new GmailBridgeClient({ url: c.env.GMAIL_BRIDGE_URL ?? "", token: c.env.GMAIL_BRIDGE_TOKEN ?? "" });
}

export function registerGmailRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/gmail*", requireAuth);
  app.use("/api/gmail", requireAuth);

  app.get("/api/gmail", async (c: Context<{ Bindings: Env }>) => {
    const bridge = getBridge(c);
    const result = await bridge.fetchMessages();
    return c.json(result);
  });

  app.post("/api/gmail/archive", async (c: Context<{ Bindings: Env }>) => {
    const bridge = getBridge(c);
    const body = await c.req.json<{ threadId?: string }>();
    if (!body.threadId) return c.json({ error: "threadId is required" }, 400);
    const result = await bridge.archiveThread(body.threadId);
    if (!result.ok) return c.json({ error: result.error }, 502);
    return c.json({ ok: true });
  });
}