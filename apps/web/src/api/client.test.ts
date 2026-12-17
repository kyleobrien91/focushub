import { describe, it, expect, vi } from "vitest";
import { api } from "./client.js";

describe("api client", () => {
  it("tasks.list calls correct endpoint", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ tasks: [] }) });
    const result = await api.tasks.list();
    expect(fetch).toHaveBeenCalledWith("/api/tasks", expect.any(Object));
    expect(result.tasks).toEqual([]);
  });
});