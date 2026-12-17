import { requireAuth } from "../middleware/auth.js";
import { bookSwapSchema } from "@focushub/shared/validation";
import { BooksRepository } from "../repositories/books.js";
import { rotateBooks } from "../services/book-rotation.js";
import { BOOK_ROTATION_DAYS, LIBRARY_NAME, BORROWBOX_URL } from "@focushub/shared/constants";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getRepo(c: Context<{ Bindings: Env }>) {
  return new BooksRepository(c.env.DB);
}

export function registerBooksRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/books*", requireAuth);
  app.use("/api/books", requireAuth);

  app.get("/api/books", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const result = await rotateBooks(repo);
    return c.json({
      books: result.activeBooks,
      rotationDays: BOOK_ROTATION_DAYS,
      libraryName: LIBRARY_NAME,
      borrowBoxUrl: BORROWBOX_URL
    });
  });

  app.post("/api/books/:id/swap", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Invalid book ID" }, 400);

    const body = await c.req.json();
    const parsed = bookSwapSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "Validation failed" }, 400);

    if (parsed.data.action === "skip") {
      await repo.updateStatus(id, "queued", new Date().toISOString());
    } else {
      await repo.updateStatus(id, "read", null);
    }

    const nextBook = await repo.findNextQueued(id);
    if (nextBook) {
      await repo.updateStatus(nextBook.id, "active", new Date().toISOString());
    }

    return c.json({ ok: true });
  });
}