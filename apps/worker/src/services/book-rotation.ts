// apps/worker/src/services/book-rotation.ts
import type { BookRow } from "../repositories/books.js";
import { BOOK_ROTATION_DAYS } from "@focushub/shared/constants";

export const BOOK_ROTATION_DAYS_MS = BOOK_ROTATION_DAYS * 24 * 60 * 60 * 1000;

export interface RotationResult {
  rotated: boolean;
  activeBooks: BookRow[];
}

export async function rotateBooks(booksRepo: { findActive(): Promise<BookRow[]>; findAll(): Promise<BookRow[]>; updateStatus(id: number, status: string, selected_at: string | null): Promise<void>; countActive(): Promise<number>; getQueuedCount(): Promise<number>; findNextQueued(): Promise<{ id: number } | null> }): Promise<RotationResult> {
  const active = await booksRepo.findActive();
  const cutoffMs = Date.now() - BOOK_ROTATION_DAYS_MS;
  let rotated = false;

  for (const book of active) {
    let selectedMs = 0;
    if (book.selected_at) {
      // Handle both SQLite format "YYYY-MM-DD HH:MM:SS" and ISO format "YYYY-MM-DDTHH:MM:SS.sssZ"
      const normalized = book.selected_at.includes("T") 
        ? book.selected_at 
        : book.selected_at.replace(" ", "T") + "Z";
      selectedMs = Date.parse(normalized);
    }
    if (selectedMs > 0 && selectedMs < cutoffMs) {
      await booksRepo.updateStatus(book.id, "queued", new Date().toISOString());
      rotated = true;
    }
  }

  const currentActive = await booksRepo.countActive();
  const needed = Math.max(0, 3 - currentActive);

  if (needed > 0) {
    const queued = await booksRepo.getQueuedCount();
    const toActivate = Math.min(needed, queued);
    for (let i = 0; i < toActivate; i++) {
      const next = await booksRepo.findNextQueued();
      if (next) {
        await booksRepo.updateStatus(next.id, "active", new Date().toISOString());
        rotated = true;
      }
    }
  }

  const finalBooks = rotated ? await booksRepo.findActive() : active;
  return { rotated, activeBooks: finalBooks };
}