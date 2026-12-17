import { Hono, Context, Next } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";

/**
 * Cloudflare Worker environment bindings.
 */
export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DASHBOARD_PIN?: string;
  GMAIL_BRIDGE_URL?: string;
  GMAIL_BRIDGE_TOKEN?: string;
}

interface TaskRow {
  id: number;
  title: string;
  bucket: "top3" | "inbox" | "action";
  source: "manual" | "gmail";
  source_ref: string | null;
  done: number;
  created_at: string;
  completed_at: string | null;
}

interface LinkRow {
  id: number;
  label: string;
  url: string;
  kind: "web" | "psrun";
  icon: string;
  category: string;
  sort_order: number;
  created_at: string;
}

interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  snippet: string;
  date: string;
  unread: boolean;
  url: string;
}

interface BookRow {
  id: number;
  title: string;
  author: string;
  why: string;
  synopsis: string | null;
  duration_hint: string;
  cover_url: string | null;
  status: "active" | "queued" | "read";
  selected_at: string | null;
}

interface CalendarEvent {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
}

const BOOK_ROTATION_DAYS = 30;

const SESSION_COOKIE = "adhd_dash_session";

const app = new Hono<{ Bindings: Env }>();

/**
 * Computes a deterministic SHA-256 hex digest for PIN session verification.
 * @param value - Input string to hash.
 * @returns Hex-encoded SHA-256 hash.
 */
async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Optional PIN authentication middleware.
 * Only enforced when DASHBOARD_PIN secret is configured.
 */
async function requireAuth(c: Context<{ Bindings: Env }>, next: Next): Promise<Response | void> {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) {
    return next();
  }
  const cookieVal = getCookie(c, SESSION_COOKIE);
  const expected = await sha256Hex(`adhd-dash:${pin}`);
  if (cookieVal !== expected) {
    return c.json({ error: "Unauthorized", authRequired: true }, 401);
  }
  return next();
}

app.get("/api/health", (c) => {
  return c.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get("/api/auth/status", async (c) => {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) {
    return c.json({ authRequired: false, authenticated: true });
  }
  const cookieVal = getCookie(c, SESSION_COOKIE);
  const expected = await sha256Hex(`adhd-dash:${pin}`);
  return c.json({
    authRequired: true,
    authenticated: cookieVal === expected,
  });
});

app.post("/api/auth/login", async (c) => {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) {
    return c.json({ ok: true });
  }
  const body = await c.req.json<{ pin?: string }>().catch(() => ({ pin: "" }));
  if (!body.pin || body.pin !== pin) {
    return c.json({ error: "Invalid PIN" }, 401);
  }
  const token = await sha256Hex(`adhd-dash:${pin}`);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return c.json({ ok: true });
});

app.post("/api/auth/logout", (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

// Protect all data endpoints when DASHBOARD_PIN is set
app.use("/api/tasks/*", requireAuth);
app.use("/api/tasks", requireAuth);
app.use("/api/links/*", requireAuth);
app.use("/api/links", requireAuth);
app.use("/api/gmail/*", requireAuth);
app.use("/api/gmail", requireAuth);
app.use("/api/books/*", requireAuth);
app.use("/api/books", requireAuth);
app.use("/api/reading/*", requireAuth);

/**
 * List tasks ordered by completion state, bucket priority, and newest first.
 */
app.get("/api/tasks", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, bucket, source, source_ref, done, created_at, completed_at
     FROM tasks
     ORDER BY done ASC, id DESC
     LIMIT 200`
  ).all<TaskRow>();
  return c.json({ tasks: results });
});

/**
 * Create a new task or action item.
 */
app.post("/api/tasks", async (c) => {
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
    const countRow = await c.env.DB.prepare(
      "SELECT COUNT(*) as cnt FROM tasks WHERE bucket = 'top3' AND done = 0"
    ).first<{ cnt: number }>();
    if ((countRow?.cnt ?? 0) >= 3) {
      return c.json(
        { error: "Today's Top 3 already has 3 active tasks. Complete or move one first!" },
        400
      );
    }
  }

  const source = body.source === "gmail" ? "gmail" : "manual";
  const sourceRef = body.source_ref ?? null;

  const result = await c.env.DB.prepare(
    `INSERT INTO tasks (title, bucket, source, source_ref)
     VALUES (?, ?, ?, ?)
     RETURNING id, title, bucket, source, source_ref, done, created_at, completed_at`
  )
    .bind(title, bucket, source, sourceRef)
    .first<TaskRow>();

  return c.json({ task: result }, 201);
});

/**
 * Update a task's completion status, bucket, or title.
 */
const VALID_TASK_BUCKETS = new Set(["top3", "inbox", "action"]);
const TOP3_LIMIT_ERROR = "Today's Top 3 already has 3 active tasks. Complete or move one first!";

function normalizeTaskBucket(
  bucket: string | undefined,
  fallback: "top3" | "inbox" | "action"
): "top3" | "inbox" | "action" {
  return bucket && VALID_TASK_BUCKETS.has(bucket) ? (bucket as "top3" | "inbox" | "action") : fallback;
}

async function hasTop3Capacity(db: D1Database, excludeId?: number): Promise<boolean> {
  const query = excludeId !== undefined
    ? db.prepare("SELECT COUNT(*) as cnt FROM tasks WHERE bucket = 'top3' AND done = 0 AND id != ?").bind(excludeId)
    : db.prepare("SELECT COUNT(*) as cnt FROM tasks WHERE bucket = 'top3' AND done = 0");
  const countRow = await query.first<{ cnt: number }>();
  return (countRow?.cnt ?? 0) < 3;
}

async function updateTaskHandler(c: Context<{ Bindings: Env }>) {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid task ID" }, 400);
  }

  const existing = await c.env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
    .bind(id)
    .first<TaskRow>();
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

  if (needsTop3Slot && !(await hasTop3Capacity(c.env.DB, id))) {
    return c.json({ error: TOP3_LIMIT_ERROR }, 400);
  }

  const completedAt = nextDone === 1 ? (existing.completed_at ?? new Date().toISOString()) : null;
  const updated = await c.env.DB.prepare(
    `UPDATE tasks
     SET title = ?, bucket = ?, done = ?, completed_at = ?
     WHERE id = ?
     RETURNING id, title, bucket, source, source_ref, done, created_at, completed_at`
  )
    .bind(nextTitle, nextBucket, nextDone, completedAt, id)
    .first<TaskRow>();

  return c.json({ task: updated });
}

app.patch("/api/tasks/:id", updateTaskHandler);

/**
 * Delete a task.
 */
app.delete("/api/tasks/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid task ID" }, 400);
  }
  await c.env.DB.prepare("DELETE FROM tasks WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

/**
 * Clear all completed tasks.
 */
app.post("/api/tasks/clear-done", async (c) => {
  await c.env.DB.prepare("DELETE FROM tasks WHERE done = 1").run();
  return c.json({ ok: true });
});

/**
 * List quick links and local PowerShell launchers.
 */
app.get("/api/links", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, label, url, kind, icon, category, sort_order, created_at
     FROM links
     ORDER BY sort_order ASC, id ASC`
  ).all<LinkRow>();
  return c.json({ links: results });
});

/**
 * Add a new quick link or local PowerShell script launcher.
 */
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
  const icon = (body.icon ?? (kind === "psrun" ? "⚡" : "🔗")).trim() || "🔗";
  const category = (body.category ?? "Quick Links").trim() || "Quick Links";
  const normalizedUrl =
    kind === "psrun" && !url.startsWith("psrun://")
      ? `psrun://${url.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : url;

  return { label, url: normalizedUrl, kind, icon, category };
}

async function createLinkHandler(c: Context<{ Bindings: Env }>) {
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

  const link = await c.env.DB.prepare(
    `INSERT INTO links (label, url, kind, icon, category)
     VALUES (?, ?, ?, ?, ?)
     RETURNING id, label, url, kind, icon, category, sort_order, created_at`
  )
    .bind(payload.label, payload.url, payload.kind, payload.icon, payload.category)
    .first<LinkRow>();

  return c.json({ link }, 201);
}

app.post("/api/links", createLinkHandler);

/**
 * Delete a quick link.
 */
app.delete("/api/links/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid link ID" }, 400);
  }
  await c.env.DB.prepare("DELETE FROM links WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

/**
 * Fetch recent/unread Gmail messages via the configured Google Apps Script bridge.
 * Falls back to sample preview data if GMAIL_BRIDGE_URL is not yet configured.
 */
app.get("/api/gmail", async (c) => {
  const bridgeUrl = c.env.GMAIL_BRIDGE_URL;
  if (!bridgeUrl) {
    const demoMessages: GmailMessage[] = [
      {
        id: "demo-1",
        threadId: "demo-1",
        subject: "Sample: Connect your Gmail Bridge in 3 minutes",
        from: "Dashboard Setup <setup@local>",
        snippet: "Deploy gmail-bridge/Code.gs as a Google Apps Script Web App and set GMAIL_BRIDGE_URL via wrangler secret put.",
        date: new Date().toISOString(),
        unread: true,
        url: "https://script.google.com",
      },
      {
        id: "demo-2",
        threadId: "demo-2",
        subject: "Sample: Invoice #1042 due Friday",
        from: "Billing <billing@example.com>",
        snippet: "Click '+ Action' to turn any email into an action item in your D1 database with one click.",
        date: new Date(Date.now() - 3600_000).toISOString(),
        unread: true,
        url: "https://mail.google.com",
      },
    ];
    return c.json({ configured: false, messages: demoMessages });
  }

  try {
    const url = new URL(bridgeUrl);
    if (c.env.GMAIL_BRIDGE_TOKEN) {
      url.searchParams.set("token", c.env.GMAIL_BRIDGE_TOKEN);
    }
    const resp = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
    });
    if (!resp.ok) {
      return c.json(
        { configured: true, error: `Gmail bridge returned HTTP ${resp.status}`, messages: [] },
        502
      );
    }
    const data = (await resp.json()) as { messages?: GmailMessage[]; error?: string };
    return c.json({
      configured: true,
      messages: data.messages ?? [],
      error: data.error,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reach Gmail bridge";
    return c.json({ configured: true, error: message, messages: [] }, 502);
  }
});

/**
 * Mark an email as read/archived via the Google Apps Script bridge.
 */
app.post("/api/gmail/archive", async (c) => {
  const bridgeUrl = c.env.GMAIL_BRIDGE_URL;
  if (!bridgeUrl) {
    return c.json({ error: "Gmail bridge not configured" }, 400);
  }
  const body = await c.req.json<{ threadId?: string }>();
  if (!body.threadId) {
    return c.json({ error: "threadId is required" }, 400);
  }

  const url = new URL(bridgeUrl);
  if (c.env.GMAIL_BRIDGE_TOKEN) {
    url.searchParams.set("token", c.env.GMAIL_BRIDGE_TOKEN);
  }

  const resp = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "archive", threadId: body.threadId }),
  });

  if (!resp.ok) {
    return c.json({ error: `Bridge returned HTTP ${resp.status}` }, 502);
  }
  return c.json({ ok: true });
});

/**
 * Computes open 20-30 minute reading windows from today's calendar events.
 * @param events - Today's calendar events from the Google Apps Script bridge.
 * @returns Suggested reading slot or null if schedule is packed.
 */
function findReadingSlot(events: CalendarEvent[]): {
  start: string;
  end: string;
  minutes: number;
  label: string;
} | null {
  const now = new Date();
  // Round up to next 5-minute mark
  const cursorStart = new Date(Math.ceil(now.getTime() / (5 * 60_000)) * 5 * 60_000);
  const dayEnd = new Date(now);
  dayEnd.setHours(22, 30, 0, 0);

  if (cursorStart >= dayEnd) {
    return null;
  }

  const busy = events
    .filter((ev) => !ev.allDay)
    .map((ev) => ({
      start: new Date(ev.start).getTime(),
      end: new Date(ev.end).getTime(),
    }))
    .filter((b) => Number.isFinite(b.start) && Number.isFinite(b.end))
    .sort((a, b) => a.start - b.start);

  let cursor = cursorStart.getTime();
  const minGapMs = 20 * 60_000;
  const idealDurationMs = 25 * 60_000;

  for (const block of busy) {
    if (block.end <= cursor) continue;
    if (block.start - cursor >= minGapMs) {
      const slotEnd = Math.min(block.start, cursor + idealDurationMs);
      const mins = Math.round((slotEnd - cursor) / 60_000);
      return {
        start: new Date(cursor).toISOString(),
        end: new Date(slotEnd).toISOString(),
        minutes: mins,
        label: `${new Date(cursor).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – ${new Date(slotEnd).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      };
    }
    cursor = Math.max(cursor, block.end);
  }

  if (dayEnd.getTime() - cursor >= minGapMs) {
    const slotEnd = Math.min(dayEnd.getTime(), cursor + idealDurationMs);
    const mins = Math.round((slotEnd - cursor) / 60_000);
    return {
      start: new Date(cursor).toISOString(),
      end: new Date(slotEnd).toISOString(),
      minutes: mins,
      label: `${new Date(cursor).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – ${new Date(slotEnd).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
    };
  }

  return null;
}

/**
 * List Top 3 recommended audiobooks, auto-rotating picks older than BOOK_ROTATION_DAYS.
 */
app.get("/api/books", async (c) => {
  const { results: active } = await c.env.DB.prepare(
    "SELECT id, title, author, why, synopsis, duration_hint, cover_url, status, selected_at FROM books WHERE status = 'active' ORDER BY id ASC"
  ).all<BookRow>();

  const cutoffMs = Date.now() - BOOK_ROTATION_DAYS * 24 * 60 * 60 * 1000;
  let rotated = false;

  for (const book of active) {
    const selectedMs = book.selected_at ? Date.parse(book.selected_at.replace(" ", "T") + "Z") : 0;
    if (selectedMs > 0 && selectedMs < cutoffMs) {
      await c.env.DB.prepare("UPDATE books SET status = 'queued', selected_at = datetime('now') WHERE id = ?")
        .bind(book.id)
        .run();
      rotated = true;
    }
  }

  // Top up to 3 active books if needed
  const { results: currentActive } = await c.env.DB.prepare(
    "SELECT id, title, author, why, synopsis, duration_hint, cover_url, status, selected_at FROM books WHERE status = 'active' ORDER BY id ASC"
  ).all<BookRow>();

  const needed = Math.max(0, 3 - currentActive.length);
  if (needed > 0) {
    const { results: queued } = await c.env.DB.prepare(
      "SELECT id FROM books WHERE status = 'queued' ORDER BY COALESCE(selected_at, '1970-01-01') ASC, id ASC LIMIT ?"
    )
      .bind(needed)
      .all<{ id: number }>();

    for (const q of queued) {
      await c.env.DB.prepare("UPDATE books SET status = 'active', selected_at = datetime('now') WHERE id = ?")
        .bind(q.id)
        .run();
      rotated = true;
    }
  }

  const finalBooks = rotated
    ? (
        await c.env.DB.prepare(
          "SELECT id, title, author, why, synopsis, duration_hint, cover_url, status, selected_at FROM books WHERE status = 'active' ORDER BY id ASC LIMIT 3"
        ).all<BookRow>()
      ).results
    : currentActive;

  return c.json({
    books: finalBooks,
    rotationDays: BOOK_ROTATION_DAYS,
    libraryName: "Southwark Libraries (BorrowBox)",
    borrowBoxUrl: "https://southwark.borrowbox.com/",
  });
});

/**
 * Mark a book as read (or skip) and promote the next queued audiobook.
 */
app.post("/api/books/:id/swap", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid book ID" }, 400);
  }

  const body = await c.req.json<{ action?: "read" | "skip" }>().catch(() => ({ action: "read" as const }));
  if (body.action === "skip") {
    // Move skipped book to the back of the queue using selected_at timestamp
    await c.env.DB.prepare("UPDATE books SET status = 'queued', selected_at = datetime('now') WHERE id = ?")
      .bind(id)
      .run();
  } else {
    await c.env.DB.prepare("UPDATE books SET status = 'read', selected_at = NULL WHERE id = ?")
      .bind(id)
      .run();
  }

  const nextBook = await c.env.DB.prepare(
    "SELECT id FROM books WHERE status = 'queued' AND id != ? ORDER BY COALESCE(selected_at, '1970-01-01') ASC, id ASC LIMIT 1"
  )
    .bind(id)
    .first<{ id: number }>();

  if (nextBook) {
    await c.env.DB.prepare("UPDATE books SET status = 'active', selected_at = datetime('now') WHERE id = ?")
      .bind(nextBook.id)
      .run();
  }

  return c.json({ ok: true });
});

/**
 * Analyze today's Google Calendar schedule via the Apps Script bridge to suggest a reading window.
 */
app.get("/api/reading/schedule", async (c) => {
  const bridgeUrl = c.env.GMAIL_BRIDGE_URL;
  if (!bridgeUrl) {
    return c.json({
      calendarConnected: false,
      suggestion: findReadingSlot([]),
      eventCount: 0,
    });
  }

  try {
    const url = new URL(bridgeUrl);
    url.searchParams.set("action", "calendar");
    if (c.env.GMAIL_BRIDGE_TOKEN) {
      url.searchParams.set("token", c.env.GMAIL_BRIDGE_TOKEN);
    }
    const resp = await fetch(url.toString(), { headers: { Accept: "application/json" } });
    const data = (await resp.json()) as { events?: CalendarEvent[]; error?: string };

    if (!resp.ok || data.error || !Array.isArray(data.events)) {
      return c.json({
        calendarConnected: false,
        suggestion: findReadingSlot([]),
        eventCount: 0,
        note: data.error || "Update Code.gs to enable Calendar schedule analysis.",
      });
    }

    return c.json({
      calendarConnected: true,
      suggestion: findReadingSlot(data.events),
      eventCount: data.events.length,
    });
  } catch {
    return c.json({
      calendarConnected: false,
      suggestion: findReadingSlot([]),
      eventCount: 0,
    });
  }
});

/**
 * Book a suggested reading/audiobook slot onto Google Calendar via Apps Script bridge.
 */
async function bookReadingSlotHandler(c: Context<{ Bindings: Env }>) {
  const bridgeUrl = c.env.GMAIL_BRIDGE_URL;
  if (!bridgeUrl) {
    return c.json({ error: "Apps Script bridge not configured" }, 400);
  }
  const body = await c.req.json<{ start?: string; end?: string; title?: string }>();
  if (!body.start || !body.end) {
    return c.json({ error: "start and end are required" }, 400);
  }

  const url = new URL(bridgeUrl);
  if (c.env.GMAIL_BRIDGE_TOKEN) {
    url.searchParams.set("token", c.env.GMAIL_BRIDGE_TOKEN);
  }

  const resp = await fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "book_reading",
      start: body.start,
      end: body.end,
      title: body.title || "🎧 Audiobook / Reading Time",
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!resp.ok || data.error) {
    return c.json({ error: data.error || `Bridge returned HTTP ${resp.status}` }, 502);
  }
  return c.json({ ok: true });
}

app.post("/api/reading/book-slot", bookReadingSlotHandler);

// Fallback to Workers Static Assets for all non-API routes
app.all("*", (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
