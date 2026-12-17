import { html, render } from "../../utils/dom.js";
import { api } from "../../api/client.js";
import { linksStore } from "../../state/links.js";
import { uiStore } from "../../state/ui.js";

export class AddLinkForm {
  constructor(private container: HTMLElement) {}

  mount() {
    this.render();
    this.bindEvents();
  }

  private render() {
    render(this.container, this.template());
  }

  private template() {
    return html`
      <button id="toggle-add-link" class="btn btn-ghost btn-sm">+ Add</button>
      <form id="add-link-form" class="inline-form hidden">
        <input id="link-label" type="text" placeholder="Label (e.g. Backup PC)" required />
        <input id="link-url" type="text" placeholder="https://... or script-id" required />
        <div class="inline-row">
          <select id="link-kind">
            <option value="web">🔗 Web Link</option>
            <option value="psrun">⚡ PowerShell (psrun://)</option>
          </select>
          <input id="link-icon" type="text" placeholder="Icon" value="⚡" maxlength="4" style="width: 64px;" />
          <button type="submit" class="btn btn-primary btn-sm">Save</button>
        </div>
      </form>
    `;
  }

  private bindEvents() {
    this.container.querySelector("#toggle-add-link")?.addEventListener("click", () => {
      this.container.querySelector("#add-link-form")?.classList.toggle("hidden");
    });

    this.container.querySelector("#add-link-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      const label = (form.querySelector("#link-label") as HTMLInputElement).value.trim();
      const url = (form.querySelector("#link-url") as HTMLInputElement).value.trim();
      const kind = (form.querySelector("#link-kind") as HTMLSelectElement).value as "web" | "psrun";
      const icon = (form.querySelector("#link-icon") as HTMLInputElement).value.trim() || "🔗";

      try {
        await api.links.create({ label, url, kind, icon });
        form.reset();
        this.container.querySelector("#add-link-form")?.classList.add("hidden");
        await loadLinks();
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to add link");
      }
    });
  }
}

async function loadLinks() {
  const { linksStore } = await import("../../state/links.js");
  const { links } = await import("../../api/client.js").then(m => m.api.links.list());
  linksStore.setLinks(links);
}