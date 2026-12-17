import { Hono, type Context } from "hono";
import { corsMiddleware } from "./middleware/cors.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { rateLimit } from "./middleware/rate-limit.js";
import {
  requireAuth,
  loginHandler,
  logoutHandler,
  authStatusHandler
} from "./middleware/auth.js";
import { validateEnv } from "./config/env.js";
import { BOOK_ROTATION_DAYS, LIBRARY_NAME, BORROWBOX_URL } from "./config/constants.js";
import { TasksRepository } from "./repositories/tasks.js";
import { LinksRepository } from "./repositories/links.js";
import { BooksRepository } from "./repositories/books.js";
import { findReadingSlot } from "./services/reading-slots.js";
import { rotateBooks } from "./services/book-rotation.js";
import { GmailBridgeClient } from "./services/gmail-bridge.js";
import type { Env } from "./types/env.js";

validateEnv({} as Env);

const app = new Hono<{ Bindings: Env }>();

// Initialize repositories and services lazily per request
function getRepos(c: Context<{ Bindings: Env }>) {
  return {
    tasksRepo: new TasksRepository(c.env.DB),
    linksRepo: new LinksRepository(c.env.DB),
    booksRepo: new BooksRepository(c.env.DB),
    gmailBridge: new GmailBridgeClient({
      url: c.env.GMAIL_BRIDGE_URL ?? "",
      token: c.env.GMAIL_BRIDGE_TOKEN,
    }),
  };
}

// Global middleware
app.use("*", corsMiddleware);
app.use("*", rateLimit);
app.onError(errorHandler);
app.notFound(notFoundHandler);

/**
 * Health check endpoint
 */
app.get("/api/health", (c) => {
  return c.json({ ok: true, timestamp: new Date().toISOString() });
});

/**
 * Auth endpoints (public)
 */
app.get("/api/auth/status", authStatusHandler);
app.post("/api/auth/login", loginHandler);
app.post("/api/auth/logout", logoutHandler);

/**
 * Protected routes - require authentication when DASHBOARD_PIN is set
 */
app.use("/api/tasks*", requireAuth);
app.use("/api/links*", requireAuth);
app.use("/api/gmail*", requireAuth);
app.use("/api/books*", requireAuth);
app.use("/api/reading*", requireAuth);

/**
 * Tasks API
 */
app.get("/api/tasks", async (c) => {
  const { tasksRepo } = getRepos(c);
  const tasks = await tasksRepo.findAll();
  return c.json({ tasks });
});

app.post("/api/tasks", async (c) => {
  const { tasksRepo } = getRepos(c);
  const body = await c.req.json<{
    title?: string;
    bucket?: "top3" | "inbox" | "action";
    source?: "manual" | "gmail";
    source_ref?: string | null;
  }>();

  const title = (body.title ?? "").trim();
  if (!title) {
    return c.json({ error: "Task title is required" }, 400);
  }

  const bucket = body.bucket && ["top3", "inbox", "action"].includes(body.bucket)
    ? body.bucket
    : "inbox";

  if (bucket === "top3") {
    const count = await tasksRepo.countActiveTop3();
    if (count >= 3) {
      return c.json(
        { error: "Today's Top 3 already has 3 active tasks. Complete or move one first!" },
        400
      );
    }
  }

  const source = body.source === "gmail" ? "gmail" : "manual";
  const sourceRef = body.source_ref ?? null;

  const task = await tasksRepo.create({ title, bucket, source, source_ref: sourceRef });
  return c.json({ task }, 201);
});

const VALID_BUCKETS = new Set(["top3", "inbox", "action"]);
const TOP3_LIMIT_ERROR = "Today's Top 3 already has 3 active tasks. Complete or move one first!";

function normalizeTaskBucket(
  bucket: string | undefined,
  fallback: "top3" | "inbox" | "action"
): "top3" | "inbox" | "action" {
  return bucket && VALID_BUCKETS.has(bucket) ? (bucket as "top3" | "inbox" | "action") : fallback;
}

async function updateTaskHandler(c: Context<{ Bindings: Env }>) {
  const { tasksRepo } = getRepos(c);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid task ID" }, 400);
  }

  const existing = await tasksRepo.findById(id);
  if (!existing) {
    return c.json({ error: "Task not found" }, 404);
  }

  const body = await c.req.json<{
    title?: string;
    bucket?: "top3" | "inbox" | "action";
    done?: boolean | number;
  }>();

  const nextTitle = body.title !== undefined ? body.title.trim() : existing.title;
  if (!nextTitle) {
    return c.json({ error: "Title cannot be empty" }, 400);
  }

  const nextBucket = normalizeTaskBucket(body.bucket, existing.bucket);
  const nextDone = body.done !== undefined ? (body.done ? 1 : 0) : existing.done;
  const needsTop3Slot = nextBucket === "top3" && nextDone === 0 && (existing.bucket !== "top3" || existing.done === 1);

  if (needsTop3Slot && (await tasksRepo.countActiveTop3(id)) >= 3) {
    return c.json({ error: TOP3_LIMIT_ERROR }, 400);
  }

  const completedAt = nextDone === 1 ? (existing.completed_at ?? new Date().toISOString()) : null;
  const updated = await tasksRepo.update(id, {
    title: nextTitle,
    bucket: nextBucket,
    done: nextDone,
    completed_at: completedAt,
  });

  return c.json({ task: updated });
}

app.patch("/api/tasks/:id", updateTaskHandler);

app.delete("/api/tasks/:id", async (c) => {
  const { tasksRepo } = getRepos(c);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid task ID" }, 400);
  }
  await tasksRepo.delete(id);
  return c.json({ ok: true });
});

app.post("/api/tasks/clear-done", async (c) => {
  const { tasksRepo } = getRepos(c);
  await tasksRepo.clearDone();
  return c.json({ ok: true });
});

/**
 * Links API
 */
app.get("/api/links", async (c) => {
  const { linksRepo } = getRepos(c);
  const links = await linksRepo.findAll();
  return c.json({ links });
});

function normalizeLinkPayload(body: {
  label?: string;
  url?: string;
  kind?: "web" | "psrun";
  icon?: string;
  category?: string;
}) {
  const label = (body.label ?? "").trim();
  const url = (body.url ?? "").trim();
  const kind: "web" | "psrun" = body.kind === "psrun" ? "psrun" : "web";
  const icon = (body.icon ?? (kind === "psrun" ? "?" : "??")).trim() || "??";
  const category = (body.category ?? "Quick Links").trim() || "Quick Links";
  const normalizedUrl =
    kind === "psrun" && !url.startsWith("psrun://")
      ? `psrun://${url.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : url;

  return { label, url: normalizedUrl, kind, icon, category };
}

async function createLinkHandler(c: Context<{ Bindings: Env }>) {
  const { linksRepo } = getRepos(c);
  const body = await c.req.json<{
    label?: string;
    url?: string;
    kind?: "web" | "psrun";
    icon?: string;
    category?: string;
  }>();

  const payload = normalizeLinkPayload(body);
  if (!payload.label || !payload.url) {
    return c.json({ error: "Label and URL/script ID are required" }, 400);
  }

  const link = await linksRepo.create(payload);
  return c.json({ link }, 201);
}

app.post("/api/links", createLinkHandler);

app.delete("/api/links/:id", async (c) => {
  const { linksRepo } = getRepos(c);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid link ID" }, 400);
  }
  await linksRepo.delete(id);
  return c.json({ ok: true });
});

/**
 * Gmail API
 */
app.get("/api/gmail", async (c) => {
  const { gmailBridge } = getRepos(c);
  const result = await gmailBridge.fetchMessages();
  return c.json(result);
});

app.post("/api/gmail/archive", async (c) => {
  const { gmailBridge } = getRepos(c);
  const body = await c.req.json<{ threadId?: string }>();
  if (!body.threadId) {
    return c.json({ error: "threadId is required" }, 400);
  }
  const result = await gmailBridge.archiveThread(body.threadId);
  if (!result.ok) {
    return c.json({ error: result.error }, 502);
  }
  return c.json({ ok: true });
});

/**
 * Books API
 */
app.get("/api/books", async (c) => {
  const { booksRepo } = getRepos(c);
  const result = await rotateBooks(booksRepo);
  return c.json({
    books: result.activeBooks,
    rotationDays: BOOK_ROTATION_DAYS,
    libraryName: LIBRARY_NAME,
    borrowBoxUrl: BORROWBOX_URL,
  });
});

app.post("/api/books/:id/swap", async (c) => {
  const { booksRepo } = getRepos(c);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid book ID" }, 400);
  }

  const body = await c.req.json<{ action?: "read" | "skip" }>().catch(() => ({ action: "read" as const }));
  if (body.action === "skip") {
    await booksRepo.updateStatus(id, "queued", new Date().toISOString());
  } else {
    await booksRepo.updateStatus(id, "read", null);
  }

  const nextBook = await booksRepo.findNextQueued(id);
  if (nextBook) {
    await booksRepo.updateStatus(nextBook.id, "active", new Date().toISOString());
  }

  return c.json({ ok: true });
});

/**
 * Reading Schedule API
 */
app.get("/api/reading/schedule", async (c) => {
  const { gmailBridge } = getRepos(c);
  if (!c.env.GMAIL_BRIDGE_URL) {
    return c.json({
      calendarConnected: false,
      suggestion: findReadingSlot([]),
      eventCount: 0,
    });
  }

  try {
    const { events, error } = await gmailBridge.fetchCalendarEvents();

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
  } catch {
    return c.json({
      calendarConnected: false,
      suggestion: findReadingSlot([]),
      eventCount: 0,
    });
  }
});

app.post("/api/reading/book-slot", async (c) => {
  const { gmailBridge } = getRepos(c);
  if (!c.env.GMAIL_BRIDGE_URL) {
    return c.json({ error: "Apps Script bridge not configured" }, 400);
  }
  const body = await c.req.json<{ start?: string; end?: string; title?: string }>();
  if (!body.start || !body.end) {
    return c.json({ error: "start and end are required" }, 400);
  }

  const result = await gmailBridge.bookReadingSlot(
    body.start,
    body.end,
    body.title || "🎧 Audiobook / Reading Time"
  );

  if (!result.ok) {
    return c.json({ error: result.error }, 502);
  }
  return c.json({ ok: true });
});

/**
 * Fallback to Workers Static Assets for all non-API routes
 */
app.all("*", (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;