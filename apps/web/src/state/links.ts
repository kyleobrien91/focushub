import { createStore } from "./store.js";
import type { Link } from "@focushub/shared/types";

interface LinksState {
  links: Link[];
  setLinks: (links: Link[]) => void;
  addLink: (link: Link) => void;
  removeLink: (id: number) => void;
}

const initialState: LinksState = {
  links: [],
  setLinks: () => {},
  addLink: () => {},
  removeLink: () => {},
};

const store = createStore<LinksState>(initialState);

store.setLinks = (links) => store.setState({ links });
store.addLink = (link) => store.setState({ links: [link, ...store.getState().links] });
store.removeLink = (id) => store.setState({ links: store.getState().links.filter(l => l.id !== id) });

export const linksStore = store;