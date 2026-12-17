import { describe, it, expect } from "vitest";
import { taskCreateSchema, taskUpdateSchema, linkCreateSchema } from "./schemas.js";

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
});