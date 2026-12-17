import { z } from "zod";
import type { Env } from "../types/env.js";

const envSchema = z.object({
  DASHBOARD_PIN: z.string().min(4).optional(),
  GMAIL_BRIDGE_URL: z.string().url().optional(),
  GMAIL_BRIDGE_TOKEN: z.string().min(1).optional()
});

export function validateEnv(env: Env): Env {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    console.warn("[Env Validation] Invalid environment:", parsed.error.flatten());
  }
  return env;
}