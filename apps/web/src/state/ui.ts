import { createStore } from "./store.js";

interface UIState {
  focusMode: boolean;
  timer: { durationSec: number; remainingSec: number; running: boolean };
  modals: { auth: boolean; gmailSetup: boolean };
  toast: string | null;
  setFocusMode: (v: boolean) => void;
  setTimer: (t: Partial<UIState["timer"]>) => void;
  setModal: (name: keyof UIState["modals"], v: boolean) => void;
  showToast: (msg: string) => void;
}

export const uiStore = createStore<UIState>({
  focusMode: false,
  timer: { durationSec: 25 * 60, remainingSec: 25 * 60, running: false },
  modals: { auth: false, gmailSetup: false },
  toast: null,
  setFocusMode: (v) => uiStore.setState({ focusMode: v }),
  setTimer: (t) => uiStore.setState({ timer: { ...uiStore.getState().timer, ...t } }),
  setModal: (name, v) => uiStore.setState({ modals: { ...uiStore.getState().modals, [name]: v } }),
  showToast: (msg) => { uiStore.setState({ toast: msg }); setTimeout(() => uiStore.setState({ toast: null }), 3500); }
});