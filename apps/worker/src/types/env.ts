import type { D1Database } from "@cloudflare/workers-types";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DASHBOARD_PIN?: string;
  GMAIL_BRIDGE_URL?: string;
  GMAIL_BRIDGE_TOKEN?: string;
}