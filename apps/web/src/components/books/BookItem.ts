import { html, render } from "../../utils/dom.js";
import { booksStore } from "../../state/books.js";
import { api } from "../../api/client.js";
import { uiStore } from "../../state/ui.js";
import type { Book } from "@focushub/shared/types";

export class BookItem {
  public container: HTMLLIElement;

  constructor(private book: Book) {
    this.container = document.createElement("li");
    this.container.className = "book-item";
  }

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <li class="book-item">
        <div class="book-synopsis">${this.book.synopsis || ""}</div>
        <img class="book-cover" src="${this.book.cover_url || ""}" alt="${this.book.title} cover" loading="lazy" onerror="this.classList.add('hidden')" />
        <div class="book-body">
          <div class="book-top">
            <span class="book-title">${this.book.title}</span>
            <span class="book-duration">${this.book.duration_hint}</span>
          </div>
          <div class="book-author">by ${this.book.author}</div>
          <div class="book-why">${this.book.why}</div>
          <div class="book-actions"></div>
        </div>
      </li>
    `;
  }

  private bindEvents() {
    const actions = this.container.querySelector(".book-actions")!;

    const borrowLink = document.createElement("a");
    borrowLink.className = "btn btn-ghost btn-sm";
    borrowLink.href = "https://southwark.borrowbox.com/";
    borrowLink.target = "_blank";
    borrowLink.rel = "noopener noreferrer";
    borrowLink.textContent = "🎧 BorrowBox";
    actions.appendChild(borrowLink);

    const copyBtn = document.createElement("button");
    copyBtn.className = "btn btn-ghost btn-sm";
    copyBtn.textContent = "📋 Copy Title";
    copyBtn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(this.book.title);
      uiStore.showToast(`Copied "${this.book.title}" — paste into BorrowBox search!`);
    });
    actions.appendChild(copyBtn);

    const doneBtn = document.createElement("button");
    doneBtn.className = "btn btn-primary btn-sm";
    doneBtn.textContent = "✓ Read";
    doneBtn.addEventListener("click", async () => {
      try {
        await api.books.swap(this.book.id, "read");
        await loadBooks();
        uiStore.showToast(`🎉 Marked "${this.book.title}" as read! Next pick loaded.`);
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to mark as read");
      }
    });
    actions.appendChild(doneBtn);

    const swapBtn = document.createElement("button");
    swapBtn.className = "btn btn-ghost btn-sm";
    swapBtn.textContent = "↻ Swap";
    swapBtn.addEventListener("click", async () => {
      try {
        await api.books.swap(this.book.id, "skip");
        await loadBooks();
        uiStore.showToast("Swapped for another recommendation.");
      } catch (err) {
        uiStore.showToast(err instanceof Error ? err.message : "Failed to swap book");
      }
    });
    actions.appendChild(swapBtn);
  }
}

async function loadBooks() {
  const { booksStore } = await import("../../state/books.js");
  const { books } = await import("../../api/client.js").then(m => m.api.books.list());
  booksStore.setBooks(books);
}