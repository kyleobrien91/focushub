import { createStore } from "./store.js";

interface TimerState {
  durationSec: number;
  remainingSec: number;
  running: boolean;
}

interface UIState {
  focusMode: boolean;
  timer: TimerState;
  modals: { auth: boolean; gmailSetup: boolean };
  toast: string | null;
  setFocusMode: (v: boolean) => void;
  setTimer: (t: Partial<TimerState>) => void;
  setModal: (name: keyof UIState["modals"], v: boolean) => void;
  showToast: (msg: string) => void;
}

const initialState: UIState = {
  focusMode: false,
  timer: { durationSec: 25 * 60, remainingSec: 25 * 60, running: false },
  modals: { auth: false, gmailSetup: false },
  toast: null,
  setFocusMode: () => {},
  setTimer: () => {},
  setModal: () => {},
  showToast: () => {},
};

const store = createStore<UIState>(initialState);
store.setFocusMode = (v) => store.setState({ focusMode: v });
store.setTimer = (t) => store.setState({ timer: { ...store.getState().timer, ...t } });
store.setModal = (name, v) => store.setState({ modals: { ...store.getState().modals, [name]: v } });
store.showToast = (msg) => {
  store.setState({ toast: msg });
  setTimeout(() => store.setState({ toast: null }), 3500);
};

export const uiStore = store;