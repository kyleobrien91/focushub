import { createStore } from "./store.js";
import type { ReadingSchedule } from "@focushub/shared/types";

interface ReadingState {
  schedule: ReadingSchedule | null;
  setSchedule: (schedule: ReadingSchedule | null) => void;
}

const initialState: ReadingState = {
  schedule: null,
  setSchedule: () => {},
};

const store = createStore<ReadingState>(initialState);
store.setSchedule = (schedule) => store.setState({ schedule });

export const readingStore = store;