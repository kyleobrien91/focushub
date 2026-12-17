import { html, render } from "../../utils/dom.js";
import { tasksStore } from "../../state/tasks.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import { TaskItem } from "./TaskItem.js";
import type { Task } from "@focushub/shared/types";

export class Top3List {
  constructor(private container: HTMLElement) {}

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <div class="card-header">
        <div>
          <h2>⭐ Today's Top 3</h2>
          <p class="muted">Pick up to 3 wins. Ignore the rest until these are done.</p>
        </div>
        <span id="top3-badge" class="badge">0 / 3</span>
      </div>
      <ul id="top3-list" class="task-list"></ul>
    `;
  }

  private bindEvents() {
    this.render();
    tasksStore.subscribe(() => this.render());
  }

  private render() {
    const top3 = tasksStore.getState().tasks.filter((t) => t.bucket === "top3");
    const top3Done = top3.filter((t) => t.done).length;
    document.getElementById("top3-badge")!.textContent = `${top3Done} / ${top3.length}`;

    const listEl = document.getElementById("top3-list")!;
    listEl.innerHTML = "";
    if (top3.length === 0) {
      listEl.innerHTML = `<li class="empty-state">Pick up to 3 important tasks for today using the bar above or ⭐ on any item below.</li>`;
    } else {
      top3.forEach(task => {
        const item = new TaskItem(task, true);
        item.mount();
        listEl.appendChild(item.container);
      });
    }
  }
}