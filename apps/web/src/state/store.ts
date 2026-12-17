type Listener = () => void;

export interface Store<T> {
  getState: () => T;
  setState: (partial: Partial<T> | ((s: T) => Partial<T>)) => void;
  subscribe: (listener: Listener) => () => void;
}

export function createStore<T>(initial: T): T & { getState: () => T; setState: (partial: Partial<T> | ((s: T) => Partial<T>)) => void; subscribe: (listener: Listener) => () => void } {
  let state = initial;
  const listeners = new Set<Listener>();

  const api = {
    getState: () => state,
    setState: (partial: Partial<T> | ((s: T) => Partial<T>)) => {
      state = (typeof partial === "function" ? partial(state) : { ...state, ...partial }) as T;
      listeners.forEach(l => l());
    },
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };

  return Object.assign({}, initial, api);
}