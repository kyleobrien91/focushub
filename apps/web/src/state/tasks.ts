import { createStore } from "./store.js";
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

export const tasksStore = createStore<TasksState>({
  tasks: [],
  activeTab: "action",
  setTasks: (tasks) => tasksStore.setState({ tasks }),
  addTask: (task) => tasksStore.setState({ tasks: [task, ...tasksStore.getState().tasks] }),
  updateTask: (id, updates) => tasksStore.setState({ tasks: tasksStore.getState().tasks.map(t => t.id === id ? { ...t, ...updates } : t) }),
  removeTask: (id) => tasksStore.setState({ tasks: tasksStore.getState().tasks.filter(t => t.id !== id) }),
  setActiveTab: (tab) => tasksStore.setState({ activeTab: tab })
});