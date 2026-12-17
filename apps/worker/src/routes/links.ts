import { requireAuth } from "../middleware/auth.js";
import { linkCreateSchema } from "@focushub/shared/validation";
import { LinksRepository } from "../repositories/links.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getRepo(c: Context<{ Bindings: Env }>) {
  return new LinksRepository(c.env.DB);
}

function normalizeLinkInput(data: { label: string; url: string; kind?: string; icon?: string; category?: string }) {
  const finalKind: "web" | "psrun" = data.kind === "psrun" ? "psrun" : "web";
  const finalIcon = data.icon?.trim() || (finalKind === "psrun" ? "⚡" : "🔗");
  const finalCategory = data.category?.trim() || "Quick Links";
  const normalizedUrl =
    finalKind === "psrun" && !data.url.startsWith("psrun://")
      ? `psrun://${data.url.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : data.url;

  return { label: data.label, url: normalizedUrl, kind: finalKind, icon: finalIcon, category: finalCategory };
}

async function listLinksHandler(c: Context<{ Bindings: Env }>) {
  const links = await getRepo(c).findAll();
  return c.json({ links });
}

async function createLinkHandler(c: Context<{ Bindings: Env }>) {
  const body = await c.req.json();
  const parsed = linkCreateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Validation failed", details: parsed.error.flatten() }, 400);
  }

  const link = await getRepo(c).create(normalizeLinkInput(parsed.data));
  return c.json({ link }, 201);
}

async function deleteLinkHandler(c: Context<{ Bindings: Env }>) {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid link ID" }, 400);
  }

  await getRepo(c).delete(id);
  return c.json({ ok: true });
}

export function registerLinksRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/links*", requireAuth);
  app.use("/api/links", requireAuth);
  app.get("/api/links", listLinksHandler);
  app.post("/api/links", createLinkHandler);
  app.delete("/api/links/:id", deleteLinkHandler);
}