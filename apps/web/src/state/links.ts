import { createStore } from "./store.js";
import type { Link } from "@focushub/shared/types";

interface LinksState {
  links: Link[];
  setLinks: (links: Link[]) => void;
  addLink: (link: Link) => void;
  removeLink: (id: number) => void;
}

export const linksStore = createStore<LinksState>({
  links: [],
  setLinks: (links) => linksStore.setState({ links }),
  addLink: (link) => linksStore.setState({ links: [link, ...linksStore.getState().links] }),
  removeLink: (id) => linksStore.setState({ links: linksStore.getState().links.filter(l => l.id !== id) })
});