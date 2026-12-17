import { uiStore } from "../../state/ui.js";

export class Toast {
  private timeoutId: number | null = null;

  constructor(private container: HTMLElement) {}

  mount() {
    uiStore.subscribe(() => this.render());
  }

  private render() {
    const toast = uiStore.getState().toast;
    if (toast) {
      this.container.textContent = toast;
      this.container.classList.remove("hidden");
      if (this.timeoutId) clearTimeout(this.timeoutId);
      this.timeoutId = window.setTimeout(() => {
        this.container.classList.add("hidden");
      }, 3500);
    } else {
      this.container.classList.add("hidden");
    }
  }
}