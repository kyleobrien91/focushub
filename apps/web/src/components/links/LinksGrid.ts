import { linksStore } from "../../state/links.js";
import { LinkTile } from "./LinkTile.js";
import type { Link } from "@focushub/shared/types";

export class LinksGrid {
  constructor(private container: HTMLElement) {}

  mount() {
    this.render();
    linksStore.subscribe(() => this.render());
  }

  private render() {
    const links = linksStore.getState().links;
    const gridEl = this.container.querySelector(".links-grid")!;
    gridEl.innerHTML = "";

    if (links.length === 0) {
      gridEl.innerHTML = `<div class="empty-state">Add your favorite sites or local PowerShell scripts.</div>`;
      return;
    }

    links.forEach((link: Link) => {
      const tile = new LinkTile(link);
      tile.mount();
      gridEl.appendChild(tile.container);
    });
  }
}