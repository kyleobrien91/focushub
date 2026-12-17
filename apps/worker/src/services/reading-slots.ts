// apps/worker/src/services/reading-slots.ts
import type { CalendarEvent, ReadingSlot } from "@focushub/shared/types";

export function findReadingSlot(events: CalendarEvent[]): ReadingSlot | null {
  const now = new Date();
  const cursorStart = new Date(Math.ceil(now.getTime() / (5 * 60_000)) * 5 * 60_000);
  const dayEnd = new Date(now);
  dayEnd.setHours(22, 30, 0, 0);

  if (cursorStart >= dayEnd) return null;

  const busy = events
    .filter((ev) => !ev.allDay)
    .map((ev) => ({
      start: new Date(ev.start).getTime(),
      end: new Date(ev.end).getTime()
    }))
    .filter((b) => Number.isFinite(b.start) && Number.isFinite(b.end))
    .sort((a, b) => a.start - b.start);

  let cursor = cursorStart.getTime();
  const minGapMs = 20 * 60_000;
  const idealDurationMs = 25 * 60_000;

  for (const block of busy) {
    if (block.end <= cursor) continue;
    if (block.start - cursor >= minGapMs) {
      const slotEnd = Math.min(block.start, cursor + idealDurationMs);
      return formatSlot(cursor, slotEnd);
    }
    cursor = Math.max(cursor, block.end);
  }

  if (dayEnd.getTime() - cursor >= minGapMs) {
    const slotEnd = Math.min(dayEnd.getTime(), cursor + idealDurationMs);
    return formatSlot(cursor, slotEnd);
  }

  return null;
}

function formatSlot(startMs: number, endMs: number): ReadingSlot {
  const start = new Date(startMs);
  const end = new Date(endMs);
  const minutes = Math.round((endMs - startMs) / 60_000);
  return {
    start: start.toISOString(),
    end: end.toISOString(),
    minutes,
    label: `${start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
  };
}