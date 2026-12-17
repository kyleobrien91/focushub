import { html, render } from "../../utils/dom.js";
import { tasksStore } from "../../state/tasks.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import type { Task } from "@focushub/shared/types";

export class TaskItem {
  public container: HTMLLIElement;

  constructor(private task: Task, private isTop3: boolean) {
    this.container = document.createElement("li");
  }

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <li class="task-item${this.task.done ? " done" : ""}">
        <input type="checkbox" class="task-check" ${this.task.done ? "checked" : ""} data-id="${this.task.id}" />
        <span class="task-title">${this.task.title}</span>
        ${this.task.source === "gmail" ? html`<span class="task-tag">Gmail</span>` : ""}
        <div class="task-actions">
          ${!this.isTop3 && !this.task.done ? html`<button class="btn-icon" data-action="promote" data-id="${this.task.id}" title="Move to Today's Top 3">⭐</button>` : ""}
          ${this.isTop3 ? html`<button class="btn-icon" data-action="demote" data-id="${this.task.id}" title="Move to Action Items">↓</button>` : ""}
          <button class="btn-icon" data-action="delete" data-id="${this.task.id}" title="Delete">✕</button>
        </div>
      </li>
    `;
  }

  private bindEvents() {
    this.container.querySelector(".task-check")?.addEventListener("change", async (e) => {
      const target = e.target as HTMLInputElement;
      const id = Number(target.dataset.id);
      try {
        await api.tasks.update(id, { done: target.checked });
        tasksStore.updateTask(id, { done: target.checked ? 1 : 0 });
        if (target.checked && this.isTop3) {
          uiStore.showToast("🎉 Nice! One Top 3 task knocked out.");
        }
      } catch (err) {
        target.checked = !target.checked;
        uiStore.showToast(err instanceof Error ? err.message : "Failed to update task");
      }
    });

    this.container.querySelector("[data-action=promote]")?.addEventListener("click", async (e) => {
      const id = Number((e.target as HTMLElement).dataset.id);
      try {
        await api.tasks.update(id, { bucket: "top3" });
        await loadTasks();
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to promote task");
      }
    });

    this.container.querySelector("[data-action=demote]")?.addEventListener("click", async (e) => {
      const id = Number((e.target as HTMLElement).dataset.id);
      try {
        await api.tasks.update(id, { bucket: "action" });
        await loadTasks();
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to demote task");
      }
    });

    this.container.querySelector("[data-action=delete]")?.addEventListener("click", async (e) => {
      const id = Number((e.target as HTMLElement).dataset.id);
      try {
        await api.tasks.delete(id);
        tasksStore.removeTask(id);
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to delete task");
      }
    });
  }
}

async function loadTasks() {
  const { tasks } = await api.tasks.list();
  tasksStore.setTasks(tasks);
}