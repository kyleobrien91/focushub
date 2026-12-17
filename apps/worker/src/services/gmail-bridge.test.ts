// apps/worker/src/services/gmail-bridge.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GmailBridgeClient } from "./gmail-bridge.js";
import type { GmailMessage, CalendarEvent } from "@focushub/shared/types";

describe("GmailBridgeClient", () => {
  let client: GmailBridgeClient;
  const mockFetch = vi.fn();
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = mockFetch;
    mockFetch.mockClear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  const mockResponse = (overrides: Partial<Response> = {}) => {
    const base: Response = {
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({}),
      text: vi.fn().mockResolvedValue(""),
      ...overrides,
    } as unknown as Response;
    return base;
  };

  describe("fetchMessages", () => {
    it("returns demo messages when no URL configured", async () => {
      client = new GmailBridgeClient({ url: "" });
      const result = await client.fetchMessages();
      expect(result.configured).toBe(false);
      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].subject).toContain("Connect your Gmail Bridge");
    });

    it("returns demo messages when URL is undefined", async () => {
      client = new GmailBridgeClient({ url: undefined as unknown as string });
      const result = await client.fetchMessages();
      expect(result.configured).toBe(false);
      expect(result.messages).toHaveLength(2);
    });

    it("fetches from bridge and returns messages on success", async () => {
      const mockMessages: GmailMessage[] = [
        { id: "1", threadId: "t1", subject: "Test", from: "test@example.com", snippet: "Hello", date: new Date().toISOString(), unread: true, url: "https://mail.google.com" },
      ];
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ messages: mockMessages }),
      }));

      client = new GmailBridgeClient({ url: "https://bridge.example.com", token: "secret" });
      const result = await client.fetchMessages();

      expect(result.configured).toBe(true);
      expect(result.messages).toEqual(mockMessages);
      // URL constructor adds trailing slash
      expect(mockFetch).toHaveBeenCalledWith(
        "https://bridge.example.com/?token=secret",
        expect.objectContaining({ headers: { Accept: "application/json" } })
      );
    });

    it("includes token in URL when provided", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        json: vi.fn().mockResolvedValue({ messages: [] }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com", token: "my-token" });
      await client.fetchMessages();
      expect(mockFetch).toHaveBeenCalledWith(
        "https://bridge.example.com/?token=my-token",
        expect.any(Object)
      );
    });

    it("does not include token when not provided", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        json: vi.fn().mockResolvedValue({ messages: [] }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      await client.fetchMessages();
      expect(mockFetch).toHaveBeenCalledWith(
        "https://bridge.example.com/",
        expect.any(Object)
      );
    });

    it("returns error when bridge returns non-ok", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: false,
        status: 500,
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.fetchMessages();
      expect(result.configured).toBe(true);
      expect(result.error).toContain("HTTP 500");
      expect(result.messages).toEqual([]);
    });

    it("returns error on network failure", async () => {
      mockFetch.mockRejectedValue(new Error("Network error"));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.fetchMessages();
      expect(result.configured).toBe(true);
      // The actual error message is the caught error's message
      expect(result.error).toBe("Network error");
      expect(result.messages).toEqual([]);
    });

    it("handles bridge response with error field", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ error: "Bridge internal error" }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.fetchMessages();
      expect(result.error).toBe("Bridge internal error");
    });
  });

  describe("archiveThread", () => {
    it("returns error when no URL configured", async () => {
      client = new GmailBridgeClient({ url: "" });
      const result = await client.archiveThread("thread-123");
      expect(result.ok).toBe(false);
      expect(result.error).toBe("Gmail bridge not configured");
    });

    it("sends archive request to bridge on success", async () => {
      mockFetch.mockResolvedValue(mockResponse({ ok: true }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com", token: "secret" });
      const result = await client.archiveThread("thread-123");
      expect(result.ok).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        "https://bridge.example.com/?token=secret",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "archive", threadId: "thread-123" }),
        })
      );
    });

    it("returns error when bridge returns non-ok", async () => {
      mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 404 }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.archiveThread("thread-123");
      expect(result.ok).toBe(false);
      expect(result.error).toContain("HTTP 404");
    });

    it("returns error on network failure", async () => {
      mockFetch.mockRejectedValue(new Error("Network error"));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.archiveThread("thread-123");
      expect(result.ok).toBe(false);
      expect(result.error).toBe("Network error");
    });
  });

  describe("fetchCalendarEvents", () => {
    it("returns empty events when no URL configured", async () => {
      client = new GmailBridgeClient({ url: "" });
      const result = await client.fetchCalendarEvents();
      expect(result.events).toEqual([]);
      expect(result.error).toBe("Bridge not configured");
    });

    it("fetches calendar events with action=calendar", async () => {
      const mockEvents: CalendarEvent[] = [
        { title: "Meeting", start: "2024-01-15T10:00:00.000Z", end: "2024-01-15T11:00:00.000Z", allDay: false },
      ];
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ events: mockEvents }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com", token: "secret" });
      const result = await client.fetchCalendarEvents();
      expect(result.events).toEqual(mockEvents);
      // URL constructor adds trailing slash and orders params differently
      expect(mockFetch).toHaveBeenCalledWith(
        "https://bridge.example.com/?token=secret&action=calendar",
        expect.objectContaining({ headers: { Accept: "application/json" } })
      );
    });

    it("returns error when bridge returns non-ok", async () => {
      mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 500 }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.fetchCalendarEvents();
      expect(result.events).toEqual([]);
      expect(result.error).toBe("Bridge returned HTTP 500");
    });

    it("returns error on network failure", async () => {
      mockFetch.mockRejectedValue(new Error("Network error"));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.fetchCalendarEvents();
      expect(result.events).toEqual([]);
      expect(result.error).toBe("Failed to fetch calendar");
    });

    it("handles bridge response with error field", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ error: "Calendar access denied" }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.fetchCalendarEvents();
      expect(result.error).toBe("Calendar access denied");
    });
  });

  describe("bookReadingSlot", () => {
    it("returns error when no URL configured", async () => {
      client = new GmailBridgeClient({ url: "" });
      const result = await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z", "Reading Time");
      expect(result.ok).toBe(false);
      expect(result.error).toBe("Bridge not configured");
    });

    it("sends book_reading action to bridge", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com", token: "secret" });
      const result = await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z", "My Reading");
      expect(result.ok).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        "https://bridge.example.com/?token=secret",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "book_reading",
            start: "2024-01-15T10:00:00.000Z",
            end: "2024-01-15T11:00:00.000Z",
            title: "My Reading",
          }),
        })
      );
    });

    it("uses default title when not provided", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ ok: true }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z");
      const callBody = JSON.parse(mockFetch.mock.calls[0][1]?.body as string);
      expect(callBody.title).toBe("🎧 Audiobook / Reading Time");
    });

    it("returns error when bridge returns non-ok", async () => {
      mockFetch.mockResolvedValue(mockResponse({ ok: false, status: 500 }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z");
      expect(result.ok).toBe(false);
      expect(result.error).toContain("HTTP 500");
    });

    it("returns error on network failure", async () => {
      mockFetch.mockRejectedValue(new Error("Network error"));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z");
      expect(result.ok).toBe(false);
      expect(result.error).toBe("Network error");
    });

    it("handles bridge response with error field", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockResolvedValue({ error: "Calendar full" }),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z");
      expect(result.ok).toBe(false);
      expect(result.error).toBe("Calendar full");
    });

    it("handles invalid JSON response gracefully", async () => {
      mockFetch.mockResolvedValue(mockResponse({
        ok: true,
        json: vi.fn().mockRejectedValue(new Error("Invalid JSON")),
      }));
      client = new GmailBridgeClient({ url: "https://bridge.example.com" });
      const result = await client.bookReadingSlot("2024-01-15T10:00:00.000Z", "2024-01-15T11:00:00.000Z");
      expect(result.ok).toBe(false);
      expect(result.error).toContain("Invalid JSON");
    });
  });
});