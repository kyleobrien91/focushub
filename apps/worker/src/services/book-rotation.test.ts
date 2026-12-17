// apps/worker/src/services/book-rotation.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { rotateBooks, BOOK_ROTATION_DAYS_MS } from "./book-rotation.js";
import type { BookRow } from "../repositories/books.js";

describe("rotateBooks", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const createMockRepo = (overrides: Partial<{
    findActive: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    updateStatus: ReturnType<typeof vi.fn>;
    countActive: ReturnType<typeof vi.fn>;
    getQueuedCount: ReturnType<typeof vi.fn>;
    findNextQueued: ReturnType<typeof vi.fn>;
  }> = {}) => ({
    findActive: vi.fn().mockResolvedValue([]),
    findAll: vi.fn().mockResolvedValue([]),
    updateStatus: vi.fn().mockResolvedValue(undefined),
    countActive: vi.fn().mockResolvedValue(0),
    getQueuedCount: vi.fn().mockResolvedValue(0),
    findNextQueued: vi.fn().mockResolvedValue(null),
    ...overrides,
  });

  it("rotates books older than cutoff", async () => {
    const oldDate = new Date(Date.now() - BOOK_ROTATION_DAYS_MS - 1000).toISOString();
    const mockRepo = createMockRepo({
      findActive: vi.fn().mockResolvedValue([{ id: 1, selected_at: oldDate, status: "active" } as BookRow]),
      countActive: vi.fn().mockResolvedValue(0),
      getQueuedCount: vi.fn().mockResolvedValue(0),
      findNextQueued: vi.fn().mockResolvedValue(null),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(true);
    expect(mockRepo.updateStatus).toHaveBeenCalledWith(1, "queued", expect.any(String));
  });

  it("does not rotate recently selected books", async () => {
    const recentDate = new Date(Date.now() - 1000).toISOString();
    const mockRepo = createMockRepo({
      findActive: vi.fn().mockResolvedValue([{ id: 1, selected_at: recentDate, status: "active" } as BookRow]),
      countActive: vi.fn().mockResolvedValue(1),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(false);
    expect(mockRepo.updateStatus).not.toHaveBeenCalled();
  });

  it("rotates multiple old books", async () => {
    const oldDate = new Date(Date.now() - BOOK_ROTATION_DAYS_MS - 1000).toISOString();
    const mockRepo = createMockRepo({
      findActive: vi.fn().mockResolvedValue([
        { id: 1, selected_at: oldDate, status: "active" } as BookRow,
        { id: 2, selected_at: oldDate, status: "active" } as BookRow,
      ]),
      countActive: vi.fn().mockResolvedValue(0),
      getQueuedCount: vi.fn().mockResolvedValue(0),
      findNextQueued: vi.fn().mockResolvedValue(null),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(true);
    expect(mockRepo.updateStatus).toHaveBeenCalledTimes(2);
    expect(mockRepo.updateStatus).toHaveBeenCalledWith(1, "queued", expect.any(String));
    expect(mockRepo.updateStatus).toHaveBeenCalledWith(2, "queued", expect.any(String));
  });

  it("activates queued books when active count < 3", async () => {
    const recentDate = new Date(Date.now() - 1000).toISOString();
    const findActiveMock = vi.fn()
      .mockResolvedValueOnce([{ id: 1, selected_at: recentDate, status: "active" } as BookRow]) // First call - before rotation
      .mockResolvedValueOnce([{ id: 1, selected_at: recentDate, status: "active" } as BookRow, { id: 3, selected_at: expect.any(String), status: "active" } as BookRow, { id: 4, selected_at: expect.any(String), status: "active" } as BookRow]); // Second call - after rotation
    const mockRepo = createMockRepo({
      findActive: findActiveMock,
      countActive: vi.fn().mockResolvedValue(1),
      getQueuedCount: vi.fn().mockResolvedValue(2),
      findNextQueued: vi.fn()
        .mockResolvedValueOnce({ id: 3 })
        .mockResolvedValueOnce({ id: 4 }),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(true);
    expect(mockRepo.updateStatus).toHaveBeenCalledWith(3, "active", expect.any(String));
    expect(mockRepo.updateStatus).toHaveBeenCalledWith(4, "active", expect.any(String));
    expect(result.activeBooks).toHaveLength(3);
  });

  it("does not activate more than needed", async () => {
    const recentDate = new Date(Date.now() - 1000).toISOString();
    const mockRepo = createMockRepo({
      findActive: vi.fn().mockResolvedValue([
        { id: 1, selected_at: recentDate, status: "active" } as BookRow,
        { id: 2, selected_at: recentDate, status: "active" } as BookRow,
      ]),
      countActive: vi.fn().mockResolvedValue(2),
      getQueuedCount: vi.fn().mockResolvedValue(5),
      findNextQueued: vi.fn().mockResolvedValue({ id: 3 }),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(true);
    expect(mockRepo.updateStatus).toHaveBeenCalledTimes(1);
    expect(mockRepo.updateStatus).toHaveBeenCalledWith(3, "active", expect.any(String));
  });

  it("does not activate if no queued books", async () => {
    const recentDate = new Date(Date.now() - 1000).toISOString();
    const mockRepo = createMockRepo({
      findActive: vi.fn().mockResolvedValue([{ id: 1, selected_at: recentDate, status: "active" } as BookRow]),
      countActive: vi.fn().mockResolvedValue(1),
      getQueuedCount: vi.fn().mockResolvedValue(0),
      findNextQueued: vi.fn().mockResolvedValue(null),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(false);
    expect(mockRepo.updateStatus).not.toHaveBeenCalledWith(expect.any(Number), "active", expect.any(String));
  });

  it("returns current active books when no rotation needed", async () => {
    const recentDate = new Date(Date.now() - 1000).toISOString();
    const activeBooks = [{ id: 1, selected_at: recentDate, status: "active" } as BookRow];
    const mockRepo = createMockRepo({
      findActive: vi.fn().mockResolvedValue(activeBooks),
      countActive: vi.fn().mockResolvedValue(1),
      getQueuedCount: vi.fn().mockResolvedValue(0),
      findNextQueued: vi.fn().mockResolvedValue(null),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(false);
    expect(result.activeBooks).toBe(activeBooks);
  });

  it("returns updated active books after rotation", async () => {
    const oldDate = new Date(Date.now() - BOOK_ROTATION_DAYS_MS - 1000).toISOString();
    const mockRepo = createMockRepo({
      findActive: vi.fn()
        .mockResolvedValueOnce([{ id: 1, selected_at: oldDate, status: "active" } as BookRow])
        .mockResolvedValueOnce([{ id: 2, selected_at: expect.any(String), status: "active" } as BookRow]),
      countActive: vi.fn().mockResolvedValue(0),
      getQueuedCount: vi.fn().mockResolvedValue(1),
      findNextQueued: vi.fn().mockResolvedValue({ id: 2 }),
    });
    const result = await rotateBooks(mockRepo as unknown as Parameters<typeof rotateBooks>[0]);
    expect(result.rotated).toBe(true);
    expect(result.activeBooks[0].id).toBe(2);
    expect(result.activeBooks[0].status).toBe("active");
  });
});