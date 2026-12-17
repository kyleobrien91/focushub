import { html, render } from "../../utils/dom.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";

export class AuthModal {
  constructor(private container: HTMLElement) {}

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <div id="auth-overlay" class="overlay hidden">
        <form id="auth-form" class="modal card">
          <h2>🔒 Unlock FocusHub</h2>
          <p class="muted">Enter your dashboard PIN to continue.</p>
          <input id="auth-pin" type="password" placeholder="Enter PIN..." autocomplete="current-password" required />
          <p id="auth-error" class="error hidden"></p>
          <button type="submit" class="btn btn-primary">Unlock</button>
        </form>
      </div>
    `;
  }

  private bindEvents() {
    this.container.querySelector("#auth-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pinInput = this.container.querySelector("#auth-pin") as HTMLInputElement;
      const errorEl = this.container.querySelector("#auth-error") as HTMLElement;
      errorEl.classList.add("hidden");

      try {
        await api.auth.login(pinInput.value);
        this.container.querySelector("#auth-overlay")?.classList.add("hidden");
        await this.bootData();
      } catch (err) {
        errorEl.textContent = err instanceof Error ? err.message : "Invalid PIN";
        errorEl.classList.remove("hidden");
      }
    });
  }

  private async bootData() {
    const { tasksStore } = await import("../../state/tasks.js");
    const { linksStore } = await import("../../state/links.js");
    const { gmailStore } = await import("../../state/gmail.js");
    const { booksStore } = await import("../../state/books.js");
    const { readingStore } = await import("../../state/reading.js");
    const { api } = await import("../../api/client.js");

    const [tasks, links, gmail, books, reading] = await Promise.all([
      api.tasks.list(),
      api.links.list(),
      api.gmail.list(),
      api.books.list(),
      api.reading.schedule(),
    ]);

    (await import("../../state/tasks.js")).tasksStore.setTasks(tasks.tasks);
    (await import("../../state/links.js")).linksStore.setLinks(links.links);
    (await import("../../state/gmail.js")).gmailStore.setGmail(gmail);
    (await import("../../state/books.js")).booksStore.setBooks(books.books);
    (await import("../../state/reading.js")).readingStore.setSchedule(reading);
  }
}