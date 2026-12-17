import { uiStore } from "../../state/ui.js";

export class FocusModeToggle {
  constructor(private btn: HTMLButtonElement) {}

  mount() {
    this.bindEvents();
  }

  private bindEvents() {
    this.btn.addEventListener("click", () => {
      const newFocusMode = !uiStore.getState().focusMode;
      uiStore.setFocusMode(newFocusMode);
      document.body.classList.toggle("focus-mode", newFocusMode);
      this.btn.textContent = newFocusMode ? "✕ Exit Focus" : "🎯 Focus Mode";
    });
  }
}