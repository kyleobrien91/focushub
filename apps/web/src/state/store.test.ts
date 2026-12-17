import { describe, it, expect } from "vitest";
import { createStore } from "./store.js";

describe("createStore", () => {
  it("initializes with initial state", () => {
    const store = createStore({ count: 0 });
    expect(store.getState().count).toBe(0);
  });
  it("updates state and notifies subscribers", () => {
    const store = createStore({ count: 0 });
    let calls = 0;
    store.subscribe(() => calls++);
    store.setState({ count: 1 });
    expect(store.getState().count).toBe(1);
    expect(calls).toBe(1);
  });
});