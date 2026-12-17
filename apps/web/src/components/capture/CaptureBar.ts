import { html, render } from "../../utils/dom.js";
import { tasksStore } from "../../state/tasks.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";

export class CaptureBar {
  constructor(private container: HTMLElement) {}

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <form id="capture-form" class="capture-bar">
        <input
          id="capture-input"
          type="text"
          placeholder="Brain dump or quick task... (press / to focus)"
          autocomplete="off"
          required
        />
        <select id="capture-bucket" aria-label="Target list">
          <option value="top3">⭐ Top 3</option>
          <option value="action">⚡ Action Item</option>
          <option value="inbox" selected>📥 Brain Dump</option>
        </select>
        <button type="submit" class="btn btn-primary">Add</button>
      </form>
      <div id="toast" class="toast hidden" role="status"></div>
    `;
  }

  private bindEvents() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "")) {
        e.preventDefault();
        const input = document.getElementById("capture-input") as HTMLInputElement;
        input?.focus();
      }
    });

    const form = document.getElementById("capture-form") as HTMLFormElement;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("capture-input") as HTMLInputElement;
      const bucketEl = document.getElementById("capture-bucket") as HTMLSelectElement;
      const bucket = (bucketEl.value || "inbox") as "top3" | "action" | "inbox";
      const title = input.value.trim();
      if (!title) return;

      try {
        await api.tasks.create({ title, bucket });
        input.value = "";
        await loadTasks();
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to add task");
      }
    });

    async function loadTasks() {
      const { tasks } = await api.tasks.list();
      tasksStore.setTasks(tasks);
    }
  }
}