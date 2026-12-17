// apps/worker/src/services/calendar.ts
import type { CalendarEvent, ReadingSlot, ReadingSchedule } from "@focushub/shared/types";
import { findReadingSlot } from "./reading-slots.js";
import type { GmailBridgeClient } from "./gmail-bridge.js";

export interface CalendarServiceConfig {
  bridgeUrl?: string;
  bridgeToken?: string;
}

export class CalendarService {
  constructor(private config: CalendarServiceConfig) {}

  async getReadingSchedule(): Promise<ReadingSchedule> {
    if (!this.config.bridgeUrl) {
      return {
        calendarConnected: false,
        suggestion: findReadingSlot([]),
        eventCount: 0,
      };
    }

    try {
      const url = new URL(this.config.bridgeUrl);
      url.searchParams.set("action", "calendar");
      if (this.config.bridgeToken) {
        url.searchParams.set("token", this.config.bridgeToken);
      }
      const resp = await fetch(url.toString(), { headers: { Accept: "application/json" } });
      const data = (await resp.json()) as { events?: CalendarEvent[]; error?: string };

      if (!resp.ok || data.error || !Array.isArray(data.events)) {
        return {
          calendarConnected: false,
          suggestion: findReadingSlot([]),
          eventCount: 0,
          note: data.error || "Update Code.gs to enable Calendar schedule analysis.",
        };
      }

      return {
        calendarConnected: true,
        suggestion: findReadingSlot(data.events),
        eventCount: data.events.length,
      };
    } catch {
      return {
        calendarConnected: false,
        suggestion: findReadingSlot([]),
        eventCount: 0,
      };
    }
  }

  async bookReadingSlot(start: string, end: string, title: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.config.bridgeUrl) {
      return { ok: false, error: "Apps Script bridge not configured" };
    }

    try {
      const url = new URL(this.config.bridgeUrl);
      if (this.config.bridgeToken) {
        url.searchParams.set("token", this.config.bridgeToken);
      }

      const resp = await fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "book_reading",
          start,
          end,
          title: title || "🎧 Audiobook / Reading Time",
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || data.error) {
        return { ok: false, error: data.error || `Bridge returned HTTP ${resp.status}` };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Failed to book slot" };
    }
  }
}

// Convenience function for direct bridge client usage
export async function fetchCalendarEvents(bridgeClient: GmailBridgeClient): Promise<{ events?: CalendarEvent[]; error?: string }> {
  return bridgeClient.fetchCalendarEvents();
}

export async function bookReadingSlotViaBridge(bridgeClient: GmailBridgeClient, start: string, end: string, title: string): Promise<{ ok: boolean; error?: string }> {
  return bridgeClient.bookReadingSlot(start, end, title);
}