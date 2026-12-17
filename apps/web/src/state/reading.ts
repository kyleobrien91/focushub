import { createStore } from "./store.js";
import type { ReadingSchedule } from "@focushub/shared/types";

interface ReadingState {
  schedule: ReadingSchedule | null;
  setSchedule: (schedule: ReadingSchedule | null) => void;
}

export const readingStore = createStore<ReadingState>({
  schedule: null,
  setSchedule: (schedule) => readingStore.setState({ schedule })
});