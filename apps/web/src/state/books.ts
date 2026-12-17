import { createStore } from "./store.js";
import type { Book } from "@focushub/shared/types";

interface BooksState {
  books: Book[];
  setBooks: (books: Book[]) => void;
}

export const booksStore = createStore<BooksState>({
  books: [],
  setBooks: (books) => booksStore.setState({ books })
});