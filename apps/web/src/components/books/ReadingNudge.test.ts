// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ReadingNudge } from "./ReadingNudge.js";
import { readingStore } from "../../state/reading.js";
import { uiStore } from "../../state/ui.js";
import { booksStore } from "../../state/books.js";
import { api } from "../../api/client.js";

/**
 * Creates a minimal DOM container with the elements expected by ReadingNudge.
 * @returns Container element mounted with nudge text and action buttons.
 */
function createContainer(): HTMLElement {
  document.body.innerHTML = `
    <div id="reading-nudge">
      <p id="reading-nudge-text"></p>
      <button id="reading-timer-btn" type="button">Timer</button>
      <button id="reading-book-btn" type="button">Book</button>
    </div>
    <button id="timer-toggle" type="button"></button>
  `;
  return document.getElementById("reading-nudge")!;
}

describe("ReadingNudge", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    readingStore.setSchedule(null);
    booksStore.setBooks([]);
  });

  it("renders packed-day fallback and hides book button when no schedule suggestion exists", () => {
    const container = createContainer();
    const nudge = new ReadingNudge(container);
    nudge.mount();

    const textEl = container.querySelector("#reading-nudge-text")!;
    const bookBtn = container.querySelector("#reading-book-btn") as HTMLButtonElement;

    expect(textEl.textContent).toContain("Your day looks packed");
    expect(bookBtn.classList.contains("hidden")).toBe(true);
  });

  it("shows suggestion, binds timer button once, and books slot when connected", async () => {
    const container = createContainer();
    const setTimerSpy = vi.spyOn(uiStore, "setTimer");
    const showToastSpy = vi.spyOn(uiStore, "showToast");
    const timerToggle = document.getElementById("timer-toggle") as HTMLButtonElement;
    const toggleClickSpy = vi.spyOn(timerToggle, "click");

    const bookSlotSpy = vi.spyOn(api.reading, "bookSlot").mockResolvedValue({ ok: true });
    const scheduleSpy = vi.spyOn(api.reading, "schedule").mockResolvedValue({
      calendarConnected: true,
      suggestion: { start: "2026-12-17T16:00:00Z", end: "2026-12-17T16:30:00Z", label: "4:00 PM", minutes: 30 },
      eventCount: 1,
    });

    booksStore.setBooks([
      { id: 1, title: "Deep Work", author: "Cal Newport", status: "active", asin: "B000", selected_at: null, created_at: "2026-12-17T00:00:00Z" },
    ]);

    const nudge = new ReadingNudge(container);
    nudge.mount();

    readingStore.setSchedule({
      calendarConnected: true,
      suggestion: { start: "2026-12-17T16:00:00Z", end: "2026-12-17T16:30:00Z", label: "4:00 PM", minutes: 30 },
      eventCount: 1,
    });

    const textEl = container.querySelector("#reading-nudge-text")!;
    const timerBtn = container.querySelector("#reading-timer-btn") as HTMLButtonElement;
    const bookBtn = container.querySelector("#reading-book-btn") as HTMLButtonElement;

    expect(textEl.textContent).toContain("Open window in your calendar: 4:00 PM (30m free)");
    expect(bookBtn.classList.contains("hidden")).toBe(false);

    // Re-trigger render to verify event listeners are only bound once
    readingStore.setSchedule({
      calendarConnected: true,
      suggestion: { start: "2026-12-17T16:00:00Z", end: "2026-12-17T16:30:00Z", label: "4:00 PM", minutes: 30 },
      eventCount: 1,
    });

    timerBtn.click();
    expect(setTimerSpy).toHaveBeenCalledTimes(1);
    expect(setTimerSpy).toHaveBeenCalledWith({ durationSec: 1200, remainingSec: 1200, running: false });
    expect(toggleClickSpy).toHaveBeenCalledTimes(1);
    expect(showToastSpy).toHaveBeenCalledWith("🎧 20-minute reading/audiobook timer started!");

    bookBtn.click();
    await vi.waitFor(() => {
      expect(bookSlotSpy).toHaveBeenCalledWith({
        start: "2026-12-17T16:00:00Z",
        end: "2026-12-17T16:30:00Z",
        title: "🎧 Audiobook Time: Deep Work",
      });
      expect(scheduleSpy).toHaveBeenCalledTimes(1);
    });
  });
});
