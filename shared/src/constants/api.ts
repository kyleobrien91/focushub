export const API_ENDPOINTS = {
  health: "/api/health",
  auth: { status: "/api/auth/status", login: "/api/auth/login", logout: "/api/auth/logout" },
  tasks: { base: "/api/tasks", item: (id: number) => `/api/tasks/${id}`, clearDone: "/api/tasks/clear-done" },
  links: { base: "/api/links", item: (id: number) => `/api/links/${id}` },
  gmail: { base: "/api/gmail", archive: "/api/gmail/archive" },
  books: { base: "/api/books", swap: (id: number) => `/api/books/${id}/swap` },
  reading: { schedule: "/api/reading/schedule", bookSlot: "/api/reading/book-slot" }
} as const;

export const ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  BRIDGE_ERROR: "BRIDGE_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR"
} as const;