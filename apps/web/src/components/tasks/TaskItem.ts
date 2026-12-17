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

  private bindEvents(): void {
    this.container.querySelector(".task-check")?.addEventListener("change", (e) => {
      void this.handleToggleDone(e.target as HTMLInputElement);
    });

    this.container.querySelector("[data-action=promote]")?.addEventListener("click", (e) => {
      const id = Number((e.target as HTMLElement).dataset.id);
      void this.handleMoveBucket(id, "top3", "promote");
    });

    this.container.querySelector("[data-action=demote]")?.addEventListener("click", (e) => {
      const id = Number((e.target as HTMLElement).dataset.id);
      void this.handleMoveBucket(id, "action", "demote");
    });

    this.container.querySelector("[data-action=delete]")?.addEventListener("click", (e) => {
      const id = Number((e.target as HTMLElement).dataset.id);
      void this.handleDelete(id);
    });
  }

  private async handleToggleDone(target: HTMLInputElement): Promise<void> {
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
  }

  private async handleMoveBucket(id: number, bucket: "top3" | "action", actionLabel: string): Promise<void> {
    try {
      await api.tasks.update(id, { bucket });
      await loadTasks();
    } catch (err) {
      uiStore.showToast(err instanceof Error ? err.message : `Failed to ${actionLabel} task`);
    }
  }

  private async handleDelete(id: number): Promise<void> {
    try {
      await api.tasks.delete(id);
      tasksStore.removeTask(id);
    } catch (err) {
      uiStore.showToast(err instanceof Error ? err.message : "Failed to delete task");
    }
  }
}

async function loadTasks() {
  const { tasks } = await api.tasks.list();
  tasksStore.setTasks(tasks);
}