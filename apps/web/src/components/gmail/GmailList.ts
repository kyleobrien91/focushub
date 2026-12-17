import { html, render } from "../../utils/dom.js";
import { gmailStore } from "../../state/gmail.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import { GmailItem } from "./GmailItem.js";

export class GmailList {
  constructor(private container: HTMLElement) {}

  mount() {
    this.render();
    gmailStore.subscribe(() => this.render());
  }

  private render() {
    const { configured, messages, error } = gmailStore.getState();
    const listEl = this.container.querySelector("ul")!;
    listEl.innerHTML = "";

    if (!configured) {
      this.container.querySelector("#gmail-setup-btn")?.classList.remove("hidden");
      this.container.querySelector("#gmail-status-text")!.textContent = "Preview mode — click Setup to connect your Gmail";
    } else {
      this.container.querySelector("#gmail-setup-btn")?.classList.add("hidden");
      this.container.querySelector("#gmail-status-text")!.textContent = `${messages.length} unread/recent messages`;
    }

    if (error) {
      listEl.innerHTML = `<li class="empty-state">Gmail Bridge Error: ${error}</li>`;
      return;
    }

    if (messages.length === 0) {
      listEl.innerHTML = `<li class="empty-state">🎉 Inbox zero! No unread messages.</li>`;
      return;
    }

    messages.forEach(msg => {
      const item = new GmailItem(msg);
      item.mount();
      listEl.appendChild(item.container);
    });
  }
}