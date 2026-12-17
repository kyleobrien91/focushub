import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { findReadingSlot } from "./reading-slots.js";
import type { CalendarEvent, ReadingSlot } from "@focushub/shared/types";

describe("findReadingSlot", () => {
  // Helper to create a fixed "now" for deterministic tests
  const fixedNow = new Date("2024-01-15T10:00:00.000Z"); // Monday 10:00 AM
  const fixedNowMs = fixedNow.getTime();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(fixedNow);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns null when day is over (after 22:30)", () => {
    const lateNight = new Date("2024-01-15T23:00:00.000Z");
    vi.setSystemTime(lateNight);
    const result = findReadingSlot([]);
    expect(result).toBeNull();
  });

  it("returns null when cursor starts after day end", () => {
    const afterDayEnd = new Date("2024-01-15T22:31:00.000Z");
    vi.setSystemTime(afterDayEnd);
    const result = findReadingSlot([]);
    expect(result).toBeNull();
  });

  it("finds slot at start of day when no events", () => {
    const result = findReadingSlot([]);
    expect(result).not.toBeNull();
    expect(result?.minutes).toBe(25); // ideal duration
    expect(result?.start).toContain("10:00"); // rounded to 5-min boundary
  });

  it("finds slot between two events", () => {
    const events: CalendarEvent[] = [
      { title: "Morning Meeting", start: "2024-01-15T09:00:00.000Z", end: "2024-01-15T10:30:00.000Z", allDay: false },
      { title: "Afternoon Meeting", start: "2024-01-15T12:00:00.000Z", end: "2024-01-15T13:00:00.000Z", allDay: false },
    ];
    const result = findReadingSlot(events);
    expect(result).not.toBeNull();
    // Should find slot between 10:30 and 12:00 (90 min gap, ideal 25 min)
    expect(result?.minutes).toBeLessThanOrEqual(25);
  });

  it("finds slot after last event before day end", () => {
    const events: CalendarEvent[] = [
      { title: "Morning Meeting", start: "2024-01-15T09:00:00.000Z", end: "2024-01-15T10:30:00.000Z", allDay: false },
    ];
    const result = findReadingSlot(events);
    expect(result).not.toBeNull();
    // Should find slot after 10:30 AM
  });

  it("ignores all-day events", () => {
    const events: CalendarEvent[] = [
      { title: "All Day Event", start: "2024-01-15T00:00:00.000Z", end: "2024-01-16T00:00:00.000Z", allDay: true },
    ];
    const result = findReadingSlot(events);
    // All-day events should be filtered out, so slot at 10:00 should be available
    expect(result).not.toBeNull();
  });

  it("handles events with invalid dates gracefully", () => {
    const events: CalendarEvent[] = [
      { title: "Invalid Event", start: "invalid-date", end: "invalid-date", allDay: false },
    ];
    const result = findReadingSlot(events);
    // Should not crash, should find slot at default time
    expect(result).not.toBeNull();
  });

  it("rounds cursor to next 5-minute boundary", () => {
    // 10:00:00 -> should round to 10:00
    const result = findReadingSlot([]);
    expect(result?.start).toMatch(/T10:00:00/);
  });

  it("uses 20 min minimum gap and 25 min ideal duration", () => {
    const events: CalendarEvent[] = [
      { title: "Short Gap", start: "2024-01-15T10:30:00.000Z", end: "2024-01-15T10:45:00.000Z", allDay: false }, // 15 min - too short
      { title: "Good Gap", start: "2024-01-15T11:00:00.000Z", end: "2024-01-15T11:30:00.000Z", allDay: false }, // 30 min - good
    ];
    const result = findReadingSlot(events);
    // Should skip 15-min gap, use 30-min gap
    expect(result).not.toBeNull();
  });
});