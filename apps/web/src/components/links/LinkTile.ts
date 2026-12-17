import { html, render } from "../../utils/dom.js";
import { linksStore } from "../../state/links.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import type { Link } from "@focushub/shared/types";

export class LinkTile {
  public container: HTMLDivElement;

  constructor(private link: Link) {
    this.container = document.createElement("div");
    this.container.className = "link-tile";
  }

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <div class="link-tile">
        <a class="link-main${this.link.kind === "psrun" ? " link-kind-ps" : ""}" href="${this.link.url}" ${this.link.kind === "web" ? 'target="_blank" rel="noopener noreferrer"' : ""} title="${this.link.url}">
          ${this.link.kind === "web" ? html`<img class="link-favicon" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(new URL(this.link.url).hostname)}&sz=64" alt="" onerror="this.classList.add('hidden')" />` : ""}
          <span>${this.link.kind === "web" ? this.link.label : `${this.link.icon} ${this.link.label}`}</span>
        </a>
        ${this.link.kind === "psrun" ? html`<button class="btn-icon" data-action="copy" title="Copy script ID">📋</button>` : ""}
        <button class="btn-icon" data-action="delete" title="Remove link">✕</button>
      </div>
    `;
  }

  private bindEvents() {
    if (this.link.kind === "psrun") {
      this.container.querySelector("[data-action=copy]")?.addEventListener("click", async () => {
        const scriptName = this.link.url.replace(/^psrun:\/\//, "");
        await navigator.clipboard.writeText(scriptName);
        uiStore.showToast(`Copied script ID: ${scriptName}`);
      });
    }

    this.container.querySelector("[data-action=delete]")?.addEventListener("click", async () => {
      try {
        await api.links.delete(this.link.id);
        const { linksStore } = await import("../../state/links.js");
        linksStore.removeLink(this.link.id);
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to delete link");
      }
    });
  }
}