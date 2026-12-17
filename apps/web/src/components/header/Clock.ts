export class Clock {
  private intervalId: number | null = null;

  constructor(
    private clockEl: HTMLElement,
    private dayProgressTextEl: HTMLElement,
    private dayBarFillEl: HTMLElement
  ) {}

  start() {
    this.update();
    this.intervalId = window.setInterval(() => this.update(), 30_000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private update() {
    const now = new Date();
    this.clockEl.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const start = new Date(now);
    start.setHours(7, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 0, 0, 0);
    const pct = Math.min(100, Math.max(0, ((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * 100));
    const left = Math.max(0, Math.round(100 - pct));
    this.dayProgressTextEl.textContent = `${left}% of waking day left`;
    this.dayBarFillEl.style.width = `${pct.toFixed(1)}%`;
  }
}