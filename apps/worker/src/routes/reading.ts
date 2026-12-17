import { requireAuth } from "../middleware/auth.js";
import { readingBookSlotSchema } from "@focushub/shared/validation";
import { GmailBridgeClient } from "../services/gmail-bridge.js";
import { findReadingSlot } from "../services/reading-slots.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getBridge(c: Context<{ Bindings: Env }>) {
  return new GmailBridgeClient({ url: c.env.GMAIL_BRIDGE_URL ?? "", token: c.env.GMAIL_BRIDGE_TOKEN ?? "" });
}

export function registerReadingRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/reading*", requireAuth);

  app.get("/api/reading/schedule", async (c: Context<{ Bindings: Env }>) => {
    const bridge = getBridge(c);
    if (!c.env.GMAIL_BRIDGE_URL) {
      return c.json({ calendarConnected: false, suggestion: findReadingSlot([]), eventCount: 0 });
    }

    const { events, error } = await bridge.fetchCalendarEvents();

    if (error || !Array.isArray(events)) {
      return c.json({
        calendarConnected: false,
        suggestion: findReadingSlot([]),
        eventCount: 0,
        note: error || "Update Code.gs to enable Calendar schedule analysis.",
      });
    }

    return c.json({
      calendarConnected: true,
      suggestion: findReadingSlot(events),
      eventCount: events.length,
    });
  });

  app.post("/api/reading/book-slot", async (c: Context<{ Bindings: Env }>) => {
    const bridge = getBridge(c);
    if (!c.env.GMAIL_BRIDGE_URL) return c.json({ error: "Apps Script bridge not configured" }, 400);
    const body = await c.req.json();
    const parsed = readingBookSlotSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "Validation failed" }, 400);

    const result = await bridge.bookReadingSlot(parsed.data.start, parsed.data.end, parsed.data.title || "🎧 Audiobook / Reading Time");
    if (!result.ok) return c.json({ error: result.error }, 502);
    return c.json({ ok: true });
  });
}