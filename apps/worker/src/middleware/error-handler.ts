import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { Env } from "../types/env.js";
import { ERROR_CODES } from "@focushub/shared/constants";

export function errorHandler(err: Error, c: Context<{ Bindings: Env }>): Response {
  const message = err instanceof Error ? err.message : "Internal server error";
  const status = err instanceof Response ? err.status : 500;
  const code = err instanceof Response ? (err as Response & { code?: unknown }).code : ERROR_CODES.INTERNAL_ERROR;

  console.error("[Error]", { message, status, code, stack: err instanceof Error ? err.stack : undefined });

  return c.json({ error: message, code }, status as ContentfulStatusCode);
}

export function notFoundHandler(c: Context<{ Bindings: Env }>): Response {
  return c.json({ error: "Not found", code: ERROR_CODES.NOT_FOUND }, 404);
}