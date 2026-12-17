import type { Task, Link, Book, GmailMessage, ReadingSchedule } from "./domain.js";

export interface HealthResponse { ok: boolean; timestamp: string; }
export interface AuthStatusResponse { authRequired: boolean; authenticated: boolean; }
export interface AuthLoginRequest { pin: string; }
export interface AuthLoginResponse { ok: boolean; }

export interface TaskCreateRequest {
  title: string;
  bucket?: "top3" | "inbox" | "action";
  source?: "manual" | "gmail";
  source_ref?: string | null;
}
export interface TaskCreateResponse { task: Task; }
export interface TaskListResponse { tasks: Task[]; }
export interface TaskUpdateRequest {
  title?: string;
  bucket?: "top3" | "inbox" | "action";
  done?: boolean | number;
}
export interface TaskUpdateResponse { task: Task; }
export interface TaskDeleteResponse { ok: boolean; }
export interface TaskClearDoneResponse { ok: boolean; }

export interface LinkCreateRequest {
  label: string;
  url: string;
  kind?: "web" | "psrun";
  icon?: string;
  category?: string;
}
export interface LinkCreateResponse { link: Link; }
export interface LinkListResponse { links: Link[]; }
export interface LinkDeleteResponse { ok: boolean; }

export interface GmailResponse {
  configured: boolean;
  messages: GmailMessage[];
  error?: string;
}
export interface GmailArchiveRequest { threadId: string; }
export interface GmailArchiveResponse { ok: boolean; }

export interface BookListResponse {
  books: Book[];
  rotationDays: number;
  libraryName: string;
  borrowBoxUrl: string;
}
export interface BookSwapRequest { action?: "read" | "skip"; }
export interface BookSwapResponse { ok: boolean; }

// ReadingScheduleResponse is equivalent to ReadingSchedule, export the type directly
export type ReadingScheduleResponse = ReadingSchedule;
export interface ReadingBookSlotRequest {
  start: string;
  end: string;
  title?: string;
}
export interface ReadingBookSlotResponse { ok: boolean; }