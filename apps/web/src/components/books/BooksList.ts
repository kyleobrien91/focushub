import { html, render } from "../../utils/dom.js";
import { booksStore } from "../../state/books.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import { BookItem } from "./BookItem.js";
import { ReadingNudge } from "./ReadingNudge.js";

export class BooksList {
  constructor(private container: HTMLElement) {}

  mount() {
    this.render();
    booksStore.subscribe(() => this.render());
  }

  private render() {
    const books = booksStore.getState().books;
    const listEl = this.container.querySelector("ul")!;
    listEl.innerHTML = "";

    if (books.length === 0) {
      listEl.innerHTML = `<li class="empty-state">All queued books finished! Add more in D1 to keep rotating.</li>`;
      return;
    }

    books.forEach(book => {
      const item = new BookItem(book);
      item.mount();
      listEl.appendChild(item.container);
    });
  }
}