import { createStore } from "./store.js";
import type { GmailMessage } from "@focushub/shared/types";

interface GmailState {
  configured: boolean;
  messages: GmailMessage[];
  error?: string;
  setGmail: (data: { configured: boolean; messages: GmailMessage[]; error?: string }) => void;
}

const initialState: GmailState = {
  configured: false,
  messages: [],
  error: undefined,
  setGmail: () => {},
};

const store = createStore<GmailState>(initialState);
store.setGmail = (data) => store.setState(data);

export const gmailStore = store;