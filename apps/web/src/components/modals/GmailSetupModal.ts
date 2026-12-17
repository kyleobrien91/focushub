import { html, render } from "../../utils/dom.js";

export class GmailSetupModal {
  constructor(private container: HTMLElement) {}

  mount() {
    render(this.container, this.template());
    this.bindEvents();
  }

  private template() {
    return html`
      <div id="gmail-modal" class="overlay hidden">
        <div class="modal card">
          <div class="modal-header">
            <h2>📧 Connect Gmail (3-Min Bridge)</h2>
            <button id="close-gmail-modal" class="btn-icon" aria-label="Close">✕</button>
          </div>
          <ol class="setup-steps">
            <li>Open <a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a> and create a new project.</li>
            <li>Paste the contents of <code>gmail-bridge/Code.gs</code> from your project folder.</li>
            <li>Set your own secret token in <code>BRIDGE_TOKEN</code> inside <code>Code.gs</code>.</li>
            <li>Click <strong>Deploy → New deployment → Web app</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>).</li>
            <li>Save the Web App URL and token in your Cloudflare Worker secrets:
              <pre><code>wrangler secret put GMAIL_BRIDGE_URL
wrangler secret put GMAIL_BRIDGE_TOKEN</code></pre>
            </li>
          </ol>
          <button id="close-gmail-modal-btn" class="btn btn-primary">Got it</button>
        </div>
      </div>
    `;
  }

  private bindEvents() {
    this.container.querySelector("#close-gmail-modal")?.addEventListener("click", () =>
      this.container.querySelector("#gmail-modal")?.classList.add("hidden")
    );
    this.container.querySelector("#close-gmail-modal-btn")?.addEventListener("click", () =>
      this.container.querySelector("#gmail-modal")?.classList.add("hidden")
    );
  }
}