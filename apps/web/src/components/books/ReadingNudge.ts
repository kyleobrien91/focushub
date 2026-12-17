import { readingStore } from "../../state/reading.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";

export class ReadingNudge {
  constructor(private container: HTMLElement) {}

  mount() {
    this.render();
    readingStore.subscribe(() => this.render());
  }

  private render() {
    const sched = readingStore.getState().schedule;
    const textEl = this.container.querySelector("#reading-nudge-text")!;
    const bookBtn = this.container.querySelector("#reading-book-btn") as HTMLButtonElement;

    if (!sched || !sched.suggestion) {
      textEl.textContent = "Your day looks packed—even 10 minutes of audiobook listening while winding down counts!";
      bookBtn.classList.add("hidden");
      return;
    }

    const slot = sched.suggestion;
    if (sched.calendarConnected) {
      textEl.textContent = `Open window in your calendar: ${slot.label} (${slot.minutes}m free) — great time for a chapter!`;
      bookBtn.classList.remove("hidden");
    } else {
      textEl.textContent = `Suggested listening window: ${slot.label} (${slot.minutes}m). Update Code.gs to sync Google Calendar gaps.`;
      bookBtn.classList.add("hidden");
    }

    this.bindActionButtons(bookBtn);
  }

  /**
   * Binds click handlers for the reading timer and calendar booking buttons once.
   * @param bookBtn The calendar booking button element.
   */
  private bindActionButtons(bookBtn: HTMLButtonElement): void {
    const timerBtn = this.container.querySelector("#reading-timer-btn") as HTMLButtonElement;
    if (timerBtn && !timerBtn.dataset.bound) {
      timerBtn.dataset.bound = "true";
      timerBtn.addEventListener("click", () => {
        uiStore.setTimer({ durationSec: 20 * 60, remainingSec: 20 * 60, running: false });
        const timerToggle = document.getElementById("timer-toggle") as HTMLButtonElement;
        if (timerToggle && !timerToggle.classList.contains("running")) {
          timerToggle.click();
        }
        uiStore.showToast("🎧 20-minute reading/audiobook timer started!");
      });
    }

    if (bookBtn && !bookBtn.dataset.bound) {
      bookBtn.dataset.bound = "true";
      bookBtn.addEventListener("click", async () => {
        const slot = readingStore.getState().schedule?.suggestion;
        if (!slot) return;
        const topBook = (await import("../../state/books.js")).booksStore.getState().books[0]?.title;
        try {
          await api.reading.bookSlot({ start: slot.start, end: slot.end, title: `🎧 Audiobook Time${topBook ? `: ${topBook}` : ""}` });
          uiStore.showToast(`📅 Booked ${slot.label} on Google Calendar!`);
          await loadReadingSchedule();
        } catch (err) {
          uiStore.showToast(err instanceof Error ? err.message : "Failed to book slot");
        }
      });
    }
  }
}

async function loadReadingSchedule() {
  try {
    const data = await import("../../api/client.js").then(m => m.api.reading.schedule());
    (await import("../../state/reading.js")).readingStore.setSchedule(data);
  } catch {
    (await import("../../state/reading.js")).readingStore.setSchedule(null);
  }
}