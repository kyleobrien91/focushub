import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { sha256Hex } from "../utils/crypto.js";
import type { Context, Next } from "hono";
import type { Env } from "../types/env.js";

const SESSION_COOKIE = "adhd_dash_session";

export async function requireAuth(c: Context<{ Bindings: Env }>, next: Next): Promise<Response | void> {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) return next();

  const cookieVal = getCookie(c, SESSION_COOKIE);
  const expected = await sha256Hex(`adhd-dash:${pin}`);
  if (cookieVal !== expected) {
    return c.json({ error: "Unauthorized", authRequired: true }, 401);
  }
  return next();
}

export async function optionalAuth(c: Context<{ Bindings: Env; Variables: { authenticated: boolean } }>, next: Next): Promise<Response | void> {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) return next();

  const cookieVal = getCookie(c, SESSION_COOKIE);
  const expected = await sha256Hex(`adhd-dash:${pin}`);
  c.set("authenticated", cookieVal === expected);
  return next();
}

export async function loginHandler(c: Context<{ Bindings: Env }>): Promise<Response> {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) return c.json({ ok: true });

  const body = await c.req.json<{ pin?: string }>().catch(() => ({ pin: "" }));
  if (!body.pin || body.pin !== pin) {
    return c.json({ error: "Invalid PIN" }, 401);
  }

  const token = await sha256Hex(`adhd-dash:${pin}`);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 60 * 60 * 24 * 30
  });
  return c.json({ ok: true });
}

export function logoutHandler(c: Context<{ Bindings: Env }>): Response {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
}

export async function authStatusHandler(c: Context<{ Bindings: Env }>): Promise<Response> {
  const pin = c.env.DASHBOARD_PIN;
  if (!pin) return c.json({ authRequired: false, authenticated: true });

  const cookieVal = getCookie(c, SESSION_COOKIE);
  const expected = await sha256Hex(`adhd-dash:${pin}`);
  return c.json({ authRequired: true, authenticated: cookieVal === expected });
}