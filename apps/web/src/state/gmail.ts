import { createStore } from "./store.js";
import type { GmailMessage } from "@focushub/shared/types";

interface GmailState {
  configured: boolean;
  messages: GmailMessage[];
  error?: string;
  setGmail: (data: { configured: boolean; messages: GmailMessage[]; error?: string }) => void;
}

export const gmailStore = createStore<GmailState>({
  configured: false,
  messages: [],
  error: undefined,
  setGmail: (data) => gmailStore.setState(data)
});