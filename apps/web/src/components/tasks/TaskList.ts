import { tasksStore } from "../../state/tasks.js";
import { TaskItem } from "./TaskItem.js";
import type { Task } from "@focushub/shared/types";

export class TaskList {
  constructor(private container: HTMLElement) {}

  mount() {
    this.render();
    tasksStore.subscribe(() => this.render());
  }

  private render() {
    const state = tasksStore.getState();
    const tasks = state.tasks.filter((t) => t.bucket === state.activeTab);
    const listEl = this.container.querySelector("ul")!;
    listEl.innerHTML = "";

    if (tasks.length === 0) {
      listEl.innerHTML = `<li class="empty-state">Nothing here yet. Use the quick capture bar or Gmail "+ Action" button.</li>`;
    } else {
      tasks.forEach(task => {
        const item = new TaskItem(task, false);
        item.mount();
        listEl.appendChild(item.container);
      });
    }
  }
}