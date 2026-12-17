import { describe, it, expect } from "vitest";
import {
  taskCreateSchema,
  taskUpdateSchema,
  linkCreateSchema,
  bookSwapSchema,
  readingBookSlotSchema,
  authLoginSchema
} from "./schemas.js";

describe("validation schemas", () => {
  it("taskCreateSchema rejects empty title", () => {
    const result = taskCreateSchema.safeParse({ title: "" });
    expect(result.success).toBe(false);
  });
  it("taskCreateSchema accepts valid input", () => {
    const result = taskCreateSchema.safeParse({ title: "Test", bucket: "inbox" });
    expect(result.success).toBe(true);
  });
  it("linkCreateSchema rejects invalid URL", () => {
    const result = linkCreateSchema.safeParse({ label: "Test", url: "not-a-url" });
    expect(result.success).toBe(false);
  });
  it("linkCreateSchema accepts valid URL", () => {
    const result = linkCreateSchema.safeParse({ label: "Test", url: "https://example.com" });
    expect(result.success).toBe(true);
  });
  it("taskUpdateSchema accepts partial updates", () => {
    const result = taskUpdateSchema.safeParse({ done: true });
    expect(result.success).toBe(true);
  });
  it("bookSwapSchema accepts read action", () => {
    const result = bookSwapSchema.safeParse({ action: "read" });
    expect(result.success).toBe(true);
  });
  it("bookSwapSchema accepts skip action", () => {
    const result = bookSwapSchema.safeParse({ action: "skip" });
    expect(result.success).toBe(true);
  });
  it("readingBookSlotSchema accepts valid datetime", () => {
    const result = readingBookSlotSchema.safeParse({ start: "2024-01-01T10:00:00Z", end: "2024-01-01T11:00:00Z" });
    expect(result.success).toBe(true);
  });
  it("authLoginSchema accepts valid pin", () => {
    const result = authLoginSchema.safeParse({ pin: "1234" });
    expect(result.success).toBe(true);
  });
});