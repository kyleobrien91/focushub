import { html, render } from "../../utils/dom.js";
import { gmailStore } from "../../state/gmail.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import type { GmailMessage } from "@focushub/shared/types";

export class GmailItem {
  public container: HTMLLIElement;

  constructor(private msg: GmailMessage) {
    this.container = document.createElement("li");
    this.container.className = "gmail-item";
  }

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <li class="gmail-item">
        <div class="gmail-top">
          <a class="gmail-subject" href="${this.msg.url}" target="_blank" rel="noopener noreferrer">${this.msg.subject || "(No subject)"}</a>
        </div>
        <div class="gmail-from">${this.msg.from || ""}</div>
        <div class="gmail-snippet">${this.msg.snippet || ""}</div>
        <div class="gmail-actions"></div>
      </li>
    `;
  }

  private bindEvents() {
    const actionsEl = this.container.querySelector(".gmail-actions")!;
    const addBtn = document.createElement("button");
    addBtn.className = "btn btn-primary btn-sm";
    addBtn.textContent = "+ Action Item";
    addBtn.addEventListener("click", async () => {
      try {
        await api.tasks.create({
          title: `Reply/Review: ${this.msg.subject}`,
          bucket: "action",
          source: "gmail",
          source_ref: this.msg.threadId,
        });
        await loadTasks();
        uiStore.showToast("Saved email as Action Item!");
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to create action item");
      }
    });
    actionsEl.appendChild(addBtn);

    if (gmailStore.getState().configured) {
      const archBtn = document.createElement("button");
      archBtn.className = "btn btn-ghost btn-sm";
      archBtn.textContent = "Archive";
      archBtn.addEventListener("click", async () => {
        try {
          await api.gmail.archive(this.msg.threadId);
          await loadGmail();
          uiStore.showToast("Archived in Gmail.");
        } catch (err) {
          uiStore.showToast(err instanceof Error ? err.message : "Failed to archive");
        }
      });
      actionsEl.appendChild(archBtn);
    }
  }
}

async function loadTasks() {
  const { tasksStore } = await import("../../state/tasks.js");
  const { tasks } = await import("../../api/client.js").then(m => m.api.tasks.list());
  tasksStore.setTasks(tasks);
}

async function loadGmail() {
  try {
    const data = await import("../../api/client.js").then(m => m.api.gmail.list());
    const { gmailStore } = await import("../../state/gmail.js");
    gmailStore.setGmail(data);
  } catch (err) {
    const { gmailStore } = await import("../../state/gmail.js");
    gmailStore.setGmail({ configured: false, messages: [], error: err instanceof Error ? err.message : "Failed to load Gmail" });
  }
}