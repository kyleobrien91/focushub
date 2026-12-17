import { html, render } from "../../utils/dom.js";
import { Clock } from "./Clock.js";
import { TimerWidget } from "./TimerWidget.js";
import { FocusModeToggle } from "./FocusModeToggle.js";
import { uiStore } from "../../state/ui.js";

export class Header {
  constructor(private container: HTMLElement) {}

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <header class="topbar">
        <div class="brand">
          <span class="logo">✦</span>
          <div>
            <h1>FocusHub</h1>
            <div class="time-meta">
              <span id="clock">--:--</span>
              <span class="dot">•</span>
              <span id="day-progress-text">--% of day left</span>
            </div>
            <div class="day-bar" title="Daylight / waking hours progress">
              <div id="day-bar-fill" class="day-bar-fill"></div>
            </div>
          </div>
        </div>

        <div class="topbar-controls">
          <div class="timer-widget" aria-label="Focus Timer">
            <span id="timer-display" class="timer-display">25:00</span>
            <div class="timer-presets">
              <button class="chip" data-mins="15">15m</button>
              <button class="chip active" data-mins="25">25m</button>
              <button class="chip" data-mins="45">45m</button>
            </div>
            <button id="timer-toggle" class="btn btn-primary btn-sm">Start</button>
            <button id="timer-reset" class="btn btn-ghost btn-sm" title="Reset timer">↺</button>
          </div>

          <button id="focus-mode-btn" class="btn btn-ghost" title="Hide everything except Today's Top 3">
            🎯 Focus Mode
          </button>
        </div>
      </header>
    `;
  }

  private bindEvents() {
    new Clock(document.getElementById("clock")!, document.getElementById("day-progress-text")!, document.getElementById("day-bar-fill")!);
    new TimerWidget(
      document.getElementById("timer-display")!,
      document.getElementById("timer-toggle") as HTMLButtonElement,
      document.getElementById("timer-reset") as HTMLButtonElement,
      document.querySelectorAll(".timer-presets .chip") as NodeListOf<HTMLButtonElement>
    );
    new FocusModeToggle(
      document.getElementById("focus-mode-btn") as HTMLButtonElement
    );
  }
}