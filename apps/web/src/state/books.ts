import { createStore } from "./store.js";
import type { Book } from "@focushub/shared/types";

interface BooksState {
  books: Book[];
  setBooks: (books: Book[]) => void;
}

const initialState: BooksState = {
  books: [],
  setBooks: () => {},
};

const store = createStore<BooksState>(initialState);
store.setBooks = (books) => store.setState({ books });

export const booksStore = store;