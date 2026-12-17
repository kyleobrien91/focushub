import { requireAuth } from "../middleware/auth.js";
import { linkCreateSchema } from "@focushub/shared/validation";
import { LinksRepository } from "../repositories/links.js";
import type { Context, Hono } from "hono";
import type { Env } from "../types/env.js";

function getRepo(c: Context<{ Bindings: Env }>) {
  return new LinksRepository(c.env.DB);
}

export function registerLinksRoutes(app: Hono<{ Bindings: Env }>) {
  app.use("/api/links*", requireAuth);
  app.use("/api/links", requireAuth);

  app.get("/api/links", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const links = await repo.findAll();
    return c.json({ links });
  });

  app.post("/api/links", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const body = await c.req.json();
    const parsed = linkCreateSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "Validation failed", details: parsed.error.flatten() }, 400);

    const { label, url, kind, icon, category } = parsed.data;
    const finalKind = kind === "psrun" ? "psrun" : "web";
    const finalIcon = icon?.trim() || (finalKind === "psrun" ? "⚡" : "🔗");
    const finalCategory = category?.trim() || "Quick Links";

    const normalizedUrl = finalKind === "psrun" && !url.startsWith("psrun://")
      ? `psrun://${url.replace(/[^a-zA-Z0-9_-]/g, "")}`
      : url;

    const link = await repo.create({ label, url: normalizedUrl, kind: finalKind, icon: finalIcon, category: finalCategory });
    return c.json({ link }, 201);
  });

  app.delete("/api/links/:id", async (c: Context<{ Bindings: Env }>) => {
    const repo = getRepo(c);
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Invalid link ID" }, 400);
    await repo.delete(id);
    return c.json({ ok: true });
  });
}