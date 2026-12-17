import type { Task, Link, Book, GmailMessage, ReadingSchedule } from "@focushub/shared/types";
import { taskCreateSchema, taskUpdateSchema, linkCreateSchema, bookSwapSchema, readingBookSlotSchema } from "@focushub/shared/validation";

const API_BASE = "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new CustomEvent("auth:required"));
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  tasks: {
    list: () => request<{ tasks: Task[] }>("/api/tasks"),
    create: (data: unknown) => { const parsed = taskCreateSchema.parse(data); return request<{ task: Task }>("/api/tasks", { method: "POST", body: JSON.stringify(parsed) }); },
    update: (id: number, data: unknown) => { const parsed = taskUpdateSchema.parse(data); return request<{ task: Task }>(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(parsed) }); },
    delete: (id: number) => request<{ ok: boolean }>(`/api/tasks/${id}`, { method: "DELETE" }),
    clearDone: () => request<{ ok: boolean }>("/api/tasks/clear-done", { method: "POST" })
  },
  links: {
    list: () => request<{ links: Link[] }>("/api/links"),
    create: (data: unknown) => { const parsed = linkCreateSchema.parse(data); return request<{ link: Link }>("/api/links", { method: "POST", body: JSON.stringify(parsed) }); },
    delete: (id: number) => request<{ ok: boolean }>(`/api/links/${id}`, { method: "DELETE" })
  },
  gmail: {
    list: () => request<{ configured: boolean; messages: GmailMessage[]; error?: string }>("/api/gmail"),
    archive: (threadId: string) => request<{ ok: boolean }>("/api/gmail/archive", { method: "POST", body: JSON.stringify({ threadId }) })
  },
  books: {
    list: () => request<{ books: Book[]; rotationDays: number; libraryName: string; borrowBoxUrl: string }>("/api/books"),
    swap: (id: number, action?: "read" | "skip") => { const parsed = bookSwapSchema.parse({ action }); return request<{ ok: boolean }>(`/api/books/${id}/swap`, { method: "POST", body: JSON.stringify(parsed) }); }
  },
  reading: {
    schedule: () => request<ReadingSchedule>("/api/reading/schedule"),
    bookSlot: (data: unknown) => { const parsed = readingBookSlotSchema.parse(data); return request<{ ok: boolean }>("/api/reading/book-slot", { method: "POST", body: JSON.stringify(parsed) }); }
  },
  auth: {
    status: () => request<{ authRequired: boolean; authenticated: boolean }>("/api/auth/status"),
    login: (pin: string) => request<{ ok: boolean }>("/api/auth/login", { method: "POST", body: JSON.stringify({ pin }) }),
    logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" })
  }
};