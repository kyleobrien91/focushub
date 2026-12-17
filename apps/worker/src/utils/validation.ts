import { z } from "zod";
import type { TaskCreateRequest, TaskUpdateRequest, LinkCreateRequest, BookSwapRequest, ReadingBookSlotRequest, AuthLoginRequest } from "@focushub/shared/types";
import {
  taskCreateSchema,
  taskUpdateSchema,
  linkCreateSchema,
  bookSwapSchema,
  readingBookSlotSchema,
  authLoginSchema
} from "@focushub/shared/validation";

export function validateTaskCreate(data: unknown): TaskCreateRequest {
  return taskCreateSchema.parse(data);
}

export function validateTaskUpdate(data: unknown): TaskUpdateRequest {
  return taskUpdateSchema.parse(data);
}

export function validateLinkCreate(data: unknown): LinkCreateRequest {
  return linkCreateSchema.parse(data);
}

export function validateBookSwap(data: unknown): BookSwapRequest {
  return bookSwapSchema.parse(data);
}

export function validateReadingBookSlot(data: unknown): ReadingBookSlotRequest {
  return readingBookSlotSchema.parse(data);
}

export function validateAuthLogin(data: unknown): AuthLoginRequest {
  return authLoginSchema.parse(data);
}

export { z };