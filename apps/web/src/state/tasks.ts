import { createStore, Store } from "./store.js";
import type { Task, TaskBucket } from "@focushub/shared/types";

interface TasksState {
  tasks: Task[];
  activeTab: "action" | "inbox";
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (id: number, updates: Partial<Task>) => void;
  removeTask: (id: number) => void;
  setActiveTab: (tab: "action" | "inbox") => void;
}

const initialState: TasksState = {
  tasks: [],
  activeTab: "action",
  setTasks: () => {},
  addTask: () => {},
  updateTask: () => {},
  removeTask: () => {},
  setActiveTab: () => {},
};

const store = createStore<TasksState>(initialState);

// Override methods after creation
store.setTasks = (tasks) => store.setState({ tasks });
store.addTask = (task) => store.setState({ tasks: [task, ...store.getState().tasks] });
store.updateTask = (id, updates) => store.setState({ tasks: store.getState().tasks.map(t => t.id === id ? { ...t, ...updates } : t) });
store.removeTask = (id) => store.setState({ tasks: store.getState().tasks.filter(t => t.id !== id) });
store.setActiveTab = (tab) => store.setState({ activeTab: tab });

export const tasksStore = store;