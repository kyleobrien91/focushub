import { booksStore } from "../../state/books.js";
import { BookItem } from "./BookItem.js";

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