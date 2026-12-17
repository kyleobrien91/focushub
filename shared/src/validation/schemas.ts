import { z } from "zod";

export const taskBucketSchema = z.enum(["top3", "inbox", "action"]);
export const taskSourceSchema = z.enum(["manual", "gmail"]);
export const linkKindSchema = z.enum(["web", "psrun"]);
export const bookStatusSchema = z.enum(["active", "queued", "read"]);

export const taskCreateSchema = z.object({
  title: z.string().min(1).max(500),
  bucket: taskBucketSchema.optional(),
  source: taskSourceSchema.optional(),
  source_ref: z.string().nullable().optional()
});

export const taskUpdateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  bucket: taskBucketSchema.optional(),
  done: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional()
});

export const linkCreateSchema = z.object({
  label: z.string().min(1).max(100),
  url: z.string().max(500),
  kind: linkKindSchema.optional(),
  icon: z.string().max(4).optional(),
  category: z.string().max(50).optional()
}).refine((data) => {
  if (data.kind === "psrun") return true;
  try { new URL(data.url); return true; } catch { return false; }
}, { message: "Invalid URL", path: ["url"] });

export const bookSwapSchema = z.object({
  action: z.enum(["read", "skip"]).optional()
});

export const readingBookSlotSchema = z.object({
  start: z.string().datetime(),
  end: z.string().datetime(),
  title: z.string().max(100).optional()
});

export const authLoginSchema = z.object({
  pin: z.string().min(4).max(20)
});