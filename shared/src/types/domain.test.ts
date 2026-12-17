import { describe, it, expect } from "vitest";
import type { Task, TaskBucket } from "./domain.js";

describe("domain types", () => {
  it("Task type accepts valid bucket values", () => {
    const task: Task = { id: 1, title: "Test", bucket: "top3", source: "manual", source_ref: null, done: 0, created_at: "", completed_at: null };
    expect(task.bucket).toBe("top3");
  });
});