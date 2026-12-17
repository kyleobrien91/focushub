// Extracted from current src/index.ts interfaces
export type TaskBucket = "top3" | "inbox" | "action";

/**
 * Cloudflare Worker environment bindings.
 * Uses global types from @cloudflare/workers-types
 */
export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DASHBOARD_PIN?: string;
  GMAIL_BRIDGE_URL?: string;
  GMAIL_BRIDGE_TOKEN?: string;
}
export type TaskSource = "manual" | "gmail";
export type LinkKind = "web" | "psrun";
export type BookStatus = "active" | "queued" | "read";

export interface Task {
  id: number;
  title: string;
  bucket: TaskBucket;
  source: TaskSource;
  source_ref: string | null;
  done: number;
  created_at: string;
  completed_at: string | null;
}

export interface Link {
  id: number;
  label: string;
  url: string;
  kind: LinkKind;
  icon: string;
  category: string;
  sort_order: number;
  created_at: string;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  why: string;
  synopsis: string | null;
  duration_hint: string;
  cover_url: string | null;
  status: BookStatus;
  selected_at: string | null;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  snippet: string;
  date: string;
  unread: boolean;
  url: string;
}

export interface CalendarEvent {
  title: string;
  start: string;
  end: string;
  allDay: boolean;
}

export interface ReadingSlot {
  start: string;
  end: string;
  minutes: number;
  label: string;
}

export interface ReadingSchedule {
  calendarConnected: boolean;
  suggestion: ReadingSlot | null;
  eventCount: number;
  note?: string;
}