import { playGentleChime } from "../../utils/audio.js";
import { uiStore } from "../../state/ui.js";

export class TimerWidget {
  private intervalId: number | null = null;

  constructor(
    private displayEl: HTMLElement,
    private toggleBtn: HTMLButtonElement,
    private resetBtn: HTMLButtonElement,
    private presetChips: NodeListOf<HTMLButtonElement>
  ) {}

  mount() {
    this.render();
    this.bindEvents();
  }

  private render() {
    const state = uiStore.getState().timer;
    const mins = Math.floor(state.remainingSec / 60);
    const secs = state.remainingSec % 60;
    this.displayEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    this.toggleBtn.textContent = state.running ? "Pause" : "Start";
  }

  private bindEvents() {
    this.toggleBtn.addEventListener("click", () => this.toggle());
    this.resetBtn.addEventListener("click", () => this.reset());

    this.presetChips.forEach(chip => {
      chip.addEventListener("click", () => {
        this.presetChips.forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        this.reset(Number(chip.dataset.mins));
      });
    });
  }

  private toggle() {
    const state = uiStore.getState().timer;
    if (state.running) {
      this.pause();
    } else {
      this.start();
    }
  }

  private start() {
    if (this.intervalId) return;
    uiStore.setState({ timer: { ...uiStore.getState().timer, running: true } });
    this.render();
    this.intervalId = window.setInterval(() => {
      const state = uiStore.getState().timer;
      state.remainingSec -= 1;
      if (state.remainingSec <= 0) {
        this.complete();
        return;
      }
      uiStore.setState({ timer: state });
      this.render();
    }, 1000);
  }

  private pause() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    uiStore.setState({ timer: { ...uiStore.getState().timer, running: false } });
    this.render();
  }

  private complete() {
    this.pause();
    uiStore.setState({ timer: { ...uiStore.getState().timer, remainingSec: uiStore.getState().timer.durationSec } });
    playGentleChime();
    uiStore.showToast("✨ Focus block complete! Take a short stretch break.");
    this.render();
  }

  private reset(mins?: number) {
    this.pause();
    if (mins) uiStore.setState({ timer: { ...uiStore.getState().timer, durationSec: mins * 60 } });
    uiStore.setState({ timer: { ...uiStore.getState().timer, remainingSec: uiStore.getState().timer.durationSec } });
    this.render();
  }
}