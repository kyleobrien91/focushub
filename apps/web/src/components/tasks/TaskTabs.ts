import { tasksStore } from "../../state/tasks.js";

export class TaskTabs {
  constructor(private container: HTMLElement) {}

  mount() {
    this.bindEvents();
  }

  private bindEvents() {
    this.container.querySelectorAll(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        this.container.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        tasksStore.setActiveTab((tab as HTMLElement).dataset.tab as "action" | "inbox");
      });
    });
  }
}