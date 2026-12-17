// apps/worker/src/services/gmail-bridge.ts
import type { GmailMessage, CalendarEvent } from "@focushub/shared/types";

export interface GmailBridgeConfig {
  url: string;
  token?: string;
}

export class GmailBridgeClient {
  constructor(private config: GmailBridgeConfig) {}

  private buildUrl(action?: string): string {
    const url = new URL(this.config.url);
    if (this.config.token) url.searchParams.set("token", this.config.token);
    if (action) url.searchParams.set("action", action);
    return url.toString();
  }

  async fetchMessages(): Promise<{ configured: boolean; messages: GmailMessage[]; error?: string }> {
    if (!this.config.url) {
      return { configured: false, messages: this.getDemoMessages() };
    }

    try {
      const resp = await fetch(this.buildUrl(), { headers: { Accept: "application/json" } });
      if (!resp.ok) {
        return { configured: true, error: `Gmail bridge returned HTTP ${resp.status}`, messages: [] };
      }
      const data = await resp.json() as { messages?: GmailMessage[]; error?: string };
      return { configured: true, messages: data.messages ?? [], error: data.error };
    } catch (err) {
      return { configured: true, error: err instanceof Error ? err.message : "Failed to reach Gmail bridge", messages: [] };
    }
  }

  async archiveThread(threadId: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.config.url) return { ok: false, error: "Gmail bridge not configured" };

    try {
      const resp = await fetch(this.buildUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive", threadId })
      });
      if (!resp.ok) return { ok: false, error: `Bridge returned HTTP ${resp.status}` };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Failed to reach bridge" };
    }
  }

  async fetchCalendarEvents(): Promise<{ events?: CalendarEvent[]; error?: string }> {
    if (!this.config.url) return { events: [], error: "Bridge not configured" };

    try {
      const resp = await fetch(this.buildUrl("calendar"), { headers: { Accept: "application/json" } });
      if (!resp.ok) {
        return { events: [], error: `Bridge returned HTTP ${resp.status}` };
      }
      const data = await resp.json() as { events?: CalendarEvent[]; error?: string };
      return { events: data.events ?? [], error: data.error };
    } catch {
      return { events: [], error: "Failed to fetch calendar" };
    }
  }

  private async parseJsonResponse<T>(resp: Response): Promise<T | null> {
    try {
      return (await resp.json()) as T;
    } catch {
      return null;
    }
  }

  async bookReadingSlot(start: string, end: string, title?: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.config.url) return { ok: false, error: "Bridge not configured" };

    const finalTitle = title || "🎧 Audiobook / Reading Time";

    try {
      const resp = await fetch(this.buildUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "book_reading", start, end, title: finalTitle })
      });
      const data = await this.parseJsonResponse<{ ok?: boolean; error?: string }>(resp);
      if (!data) return { ok: false, error: "Invalid JSON response from bridge" };
      if (!resp.ok || data.error) return { ok: false, error: data.error || `Bridge returned HTTP ${resp.status}` };
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Failed to book slot" };
    }
  }

  private getDemoMessages(): GmailMessage[] {
    return [
      { id: "demo-1", threadId: "demo-1", subject: "Sample: Connect your Gmail Bridge", from: "Dashboard Setup <setup@local>", snippet: "Deploy gmail-bridge/Code.gs...", date: new Date().toISOString(), unread: true, url: "https://script.google.com" },
      { id: "demo-2", threadId: "demo-2", subject: "Sample: Invoice #1042 due Friday", from: "Billing <billing@example.com>", snippet: "Click '+ Action' to turn any email into an action item...", date: new Date(Date.now() - 3600_000).toISOString(), unread: true, url: "https://mail.google.com" }
    ];
  }
}