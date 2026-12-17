/**
 * FocusHub client controller: tasks, focus timer, launchers, and Gmail triage.
 */

const state = {
  tasks: [],
  links: [],
  books: [],
  readingSchedule: null,
  gmail: { configured: false, messages: [] },
  activeTab: "action",
  focusMode: false,
  timer: {
    durationSec: 25 * 60,
    remainingSec: 25 * 60,
    running: false,
    intervalId: null,
  },
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(showToast._tid);
  showToast._tid = setTimeout(() => el.classList.add("hidden"), 3500);
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      $("auth-overlay").classList.remove("hidden");
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// --- Clock & Day Progress (Time Blindness Helper) ---
function updateClock() {
  const now = new Date();
  $("clock").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // Assume 07:00 - 23:00 waking window (16 hours)
  const start = new Date(now);
  start.setHours(7, 0, 0, 0);
  const end = new Date(now);
  end.setHours(23, 0, 0, 0);
  const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const left = Math.max(0, Math.round(100 - pct));
  $("day-progress-text").textContent = `${left}% of waking day left`;
  $("day-bar-fill").style.width = `${pct.toFixed(1)}%`;
}

// --- Gentle Focus Timer ---
function renderTimer() {
  const mins = Math.floor(state.timer.remainingSec / 60);
  const secs = state.timer.remainingSec % 60;
  $("timer-display").textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  $("timer-toggle").textContent = state.timer.running ? "Pause" : "Start";
}

function playGentleChime() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.1);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

function toggleTimer() {
  if (state.timer.running) {
    clearInterval(state.timer.intervalId);
    state.timer.running = false;
    renderTimer();
    return;
  }
  state.timer.running = true;
  renderTimer();
  state.timer.intervalId = setInterval(() => {
    state.timer.remainingSec -= 1;
    if (state.timer.remainingSec <= 0) {
      clearInterval(state.timer.intervalId);
      state.timer.running = false;
      state.timer.remainingSec = state.timer.durationSec;
      playGentleChime();
      showToast("✨ Focus block complete! Take a short stretch break.");
    }
    renderTimer();
  }, 1000);
}

function resetTimer(mins) {
  clearInterval(state.timer.intervalId);
  state.timer.running = false;
  if (mins) state.timer.durationSec = mins * 60;
  state.timer.remainingSec = state.timer.durationSec;
  renderTimer();
}

// --- Tasks ---
function renderTasks() {
  const top3 = state.tasks.filter((t) => t.bucket === "top3");
  const top3Done = top3.filter((t) => t.done).length;
  $("top3-badge").textContent = `${top3Done} / ${top3.length}`;

  const top3El = $("top3-list");
  top3El.innerHTML = "";
  if (top3.length === 0) {
    top3El.innerHTML = `<li class="empty-state">Pick up to 3 important tasks for today using the bar above or ⭐ on any item below.</li>`;
  } else {
    top3.forEach((t) => top3El.appendChild(createTaskItem(t, true)));
  }

  const actions = state.tasks.filter((t) => t.bucket === "action");
  const inbox = state.tasks.filter((t) => t.bucket === "inbox");
  $("action-count").textContent = actions.filter((t) => !t.done).length;
  $("inbox-count").textContent = inbox.filter((t) => !t.done).length;

  const list = state.activeTab === "action" ? actions : inbox;
  const secEl = $("secondary-task-list");
  secEl.innerHTML = "";
  if (list.length === 0) {
    secEl.innerHTML = `<li class="empty-state">Nothing here yet. Use the quick capture bar or Gmail "+ Action" button.</li>`;
  } else {
    list.forEach((t) => secEl.appendChild(createTaskItem(t, false)));
  }
}

function createIconButton(title, text, onClick) {
  const btn = document.createElement("button");
  btn.className = "btn-icon";
  btn.title = title;
  btn.textContent = text;
  btn.addEventListener("click", onClick);
  return btn;
}

function createTaskCheckbox(task, isTop3) {
  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.className = "task-check";
  cb.checked = Boolean(task.done);
  cb.addEventListener("change", async () => {
    try {
      await api(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ done: cb.checked }),
      });
      await loadTasks();
      if (cb.checked && isTop3) {
        showToast("🎉 Nice! One Top 3 task knocked out.");
      }
    } catch (err) {
      showToast(err.message);
      cb.checked = !cb.checked;
    }
  });
  return cb;
}

function createTaskActions(task, isTop3) {
  const actions = document.createElement("div");
  actions.className = "task-actions";

  if (!isTop3 && !task.done) {
    actions.appendChild(
      createIconButton("Move to Today's Top 3", "⭐", async () => {
        try {
          await api(`/api/tasks/${task.id}`, {
            method: "PATCH",
            body: JSON.stringify({ bucket: "top3" }),
          });
          await loadTasks();
        } catch (err) {
          showToast(err.message);
        }
      })
    );
  } else if (isTop3) {
    actions.appendChild(
      createIconButton("Move back to Action Items", "↓", async () => {
        await api(`/api/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({ bucket: "action" }),
        });
        await loadTasks();
      })
    );
  }

  actions.appendChild(
    createIconButton("Delete", "✕", async () => {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      await loadTasks();
    })
  );
  return actions;
}

function createTaskItem(task, isTop3) {
  const li = document.createElement("li");
  li.className = `task-item${task.done ? " done" : ""}`;

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  li.appendChild(createTaskCheckbox(task, isTop3));
  li.appendChild(title);

  if (task.source === "gmail") {
    const tag = document.createElement("span");
    tag.className = "task-tag";
    tag.textContent = "Gmail";
    li.appendChild(tag);
  }

  li.appendChild(createTaskActions(task, isTop3));
  return li;
}

async function loadTasks() {
  const data = await api("/api/tasks");
  state.tasks = data.tasks || [];
  renderTasks();
}

// --- Links & Local PowerShell Launchers ---
function renderLinks() {
  const grid = $("links-grid");
  grid.innerHTML = "";
  if (state.links.length === 0) {
    grid.innerHTML = `<div class="empty-state">Add your favorite sites or local PowerShell scripts.</div>`;
    return;
  }

  state.links.forEach((link) => {
    const tile = document.createElement("div");
    tile.className = "link-tile";

    const a = document.createElement("a");
    a.className = `link-main${link.kind === "psrun" ? " link-kind-ps" : ""}`;
    a.href = link.url;
    if (link.kind === "web") {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      try {
        const hostname = new URL(link.url).hostname;
        const img = document.createElement("img");
        img.className = "link-favicon";
        img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
        img.alt = "";
        img.onerror = () => img.remove();
        a.appendChild(img);
      } catch {
        // Fallback to emoji icon only
      }
    }
    a.title = link.url;
    const labelSpan = document.createElement("span");
    labelSpan.textContent = link.kind === "web" ? link.label : `${link.icon} ${link.label}`;
    a.appendChild(labelSpan);
    tile.appendChild(a);

    if (link.kind === "psrun") {
      const copyBtn = document.createElement("button");
      copyBtn.className = "btn-icon";
      copyBtn.title = "Copy script ID";
      copyBtn.textContent = "📋";
      copyBtn.addEventListener("click", async () => {
        const scriptName = link.url.replace(/^psrun:\/\//, "");
        await navigator.clipboard.writeText(scriptName);
        showToast(`Copied script ID: ${scriptName}`);
      });
      tile.appendChild(copyBtn);
    }

    const delBtn = document.createElement("button");
    delBtn.className = "btn-icon";
    delBtn.title = "Remove link";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", async () => {
      await api(`/api/links/${link.id}`, { method: "DELETE" });
      await loadLinks();
    });
    tile.appendChild(delBtn);

    grid.appendChild(tile);
  });
}

async function loadLinks() {
  const data = await api("/api/links");
  state.links = data.links || [];
  renderLinks();
}

// --- Gmail Triage ---
function renderGmail() {
  const list = $("gmail-list");
  list.innerHTML = "";

  if (!state.gmail.configured) {
    $("gmail-setup-btn").classList.remove("hidden");
    $("gmail-status-text").textContent = "Preview mode — click Setup to connect your Gmail";
  } else {
    $("gmail-setup-btn").classList.add("hidden");
    $("gmail-status-text").textContent = `${state.gmail.messages.length} unread/recent messages`;
  }

  if (state.gmail.error) {
    list.innerHTML = `<li class="empty-state">Gmail Bridge Error: ${state.gmail.error}</li>`;
    return;
  }

  if (state.gmail.messages.length === 0) {
    list.innerHTML = `<li class="empty-state">🎉 Inbox zero! No unread messages.</li>`;
    return;
  }

  state.gmail.messages.forEach((msg) => {
    const li = document.createElement("li");
    li.className = "gmail-item";

    li.innerHTML = `
      <div class="gmail-top">
        <a class="gmail-subject" href="${msg.url}" target="_blank" rel="noopener noreferrer"></a>
      </div>
      <div class="gmail-from"></div>
      <div class="gmail-snippet"></div>
      <div class="gmail-actions"></div>
    `;
    li.querySelector(".gmail-subject").textContent = msg.subject || "(No subject)";
    li.querySelector(".gmail-from").textContent = msg.from || "";
    li.querySelector(".gmail-snippet").textContent = msg.snippet || "";

    const actionsEl = li.querySelector(".gmail-actions");
    const addBtn = document.createElement("button");
    addBtn.className = "btn btn-primary btn-sm";
    addBtn.textContent = "+ Action Item";
    addBtn.addEventListener("click", async () => {
      await api("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: `Reply/Review: ${msg.subject}`,
          bucket: "action",
          source: "gmail",
          source_ref: msg.threadId,
        }),
      });
      await loadTasks();
      showToast("Saved email as Action Item!");
    });
    actionsEl.appendChild(addBtn);

    if (state.gmail.configured) {
      const archBtn = document.createElement("button");
      archBtn.className = "btn btn-ghost btn-sm";
      archBtn.textContent = "Archive";
      archBtn.addEventListener("click", async () => {
        await api("/api/gmail/archive", {
          method: "POST",
          body: JSON.stringify({ threadId: msg.threadId }),
        });
        await loadGmail();
        showToast("Archived in Gmail.");
      });
      actionsEl.appendChild(archBtn);
    }

    list.appendChild(li);
  });
}

async function loadGmail() {
  try {
    const data = await api("/api/gmail");
    state.gmail = data;
    renderGmail();
  } catch (err) {
    state.gmail = { configured: false, messages: [], error: err.message };
    renderGmail();
  }
}

// --- Reading & Audiobooks ---
function createBookActionButton(className, label, onClick) {
  const btn = document.createElement("button");
  btn.className = className;
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

function createBookCard(book) {
  const li = document.createElement("li");
  li.className = "book-item";
  li.innerHTML = `
    <div class="book-synopsis"></div>
    <img class="book-cover" alt="" loading="lazy" />
    <div class="book-body">
      <div class="book-top">
        <span class="book-title"></span>
        <span class="book-duration"></span>
      </div>
      <div class="book-author"></div>
      <div class="book-why"></div>
      <div class="book-actions"></div>
    </div>
  `;
  const synopsisEl = li.querySelector(".book-synopsis");
  if (book.synopsis) {
    synopsisEl.textContent = book.synopsis;
  } else {
    synopsisEl.remove();
  }
  const img = li.querySelector(".book-cover");
  if (book.cover_url) {
    img.src = book.cover_url;
    img.alt = `${book.title} cover`;
    img.onerror = () => img.classList.add("hidden");
  } else {
    img.classList.add("hidden");
  }
  li.querySelector(".book-title").textContent = book.title;
  li.querySelector(".book-duration").textContent = book.duration_hint;
  li.querySelector(".book-author").textContent = `by ${book.author}`;
  li.querySelector(".book-why").textContent = book.why;

  const actions = li.querySelector(".book-actions");
  const borrowLink = document.createElement("a");
  borrowLink.className = "btn btn-ghost btn-sm";
  borrowLink.href = "https://southwark.borrowbox.com/";
  borrowLink.target = "_blank";
  borrowLink.rel = "noopener noreferrer";
  borrowLink.textContent = "🎧 BorrowBox";
  actions.appendChild(borrowLink);

  actions.appendChild(
    createBookActionButton("btn btn-ghost btn-sm", "📋 Copy Title", async () => {
      await navigator.clipboard.writeText(book.title);
      showToast(`Copied "${book.title}" — paste into BorrowBox search!`);
    })
  );
  actions.appendChild(
    createBookActionButton("btn btn-primary btn-sm", "✓ Read", async () => {
      await api(`/api/books/${book.id}/swap`, {
        method: "POST",
        body: JSON.stringify({ action: "read" }),
      });
      await loadBooks();
      showToast(`🎉 Marked "${book.title}" as read! Next pick loaded.`);
    })
  );
  actions.appendChild(
    createBookActionButton("btn btn-ghost btn-sm", "↻ Swap", async () => {
      await api(`/api/books/${book.id}/swap`, {
        method: "POST",
        body: JSON.stringify({ action: "skip" }),
      });
      await loadBooks();
      showToast("Swapped for another recommendation.");
    })
  );

  return li;
}

function renderBooks() {
  const list = $("books-list");
  list.innerHTML = "";
  if (state.books.length === 0) {
    list.innerHTML = `<li class="empty-state">All queued books finished! Add more in D1 to keep rotating.</li>`;
    return;
  }

  state.books.forEach((book) => {
    list.appendChild(createBookCard(book));
  });
}

function renderReadingSchedule() {
  const sched = state.readingSchedule;
  const textEl = $("reading-nudge-text");
  const bookBtn = $("reading-book-btn");

  if (!sched || !sched.suggestion) {
    textEl.textContent = "Your day looks packed—even 10 minutes of audiobook listening while winding down counts!";
    bookBtn.classList.add("hidden");
    return;
  }

  const slot = sched.suggestion;
  if (sched.calendarConnected) {
    textEl.textContent = `Open window in your calendar: ${slot.label} (${slot.minutes}m free) — great time for a chapter!`;
    bookBtn.classList.remove("hidden");
  } else {
    textEl.textContent = `Suggested listening window: ${slot.label} (${slot.minutes}m). Update Code.gs to sync Google Calendar gaps.`;
    bookBtn.classList.add("hidden");
  }
}

async function loadBooks() {
  const data = await api("/api/books");
  state.books = data.books || [];
  renderBooks();
}

async function loadReadingSchedule() {
  try {
    state.readingSchedule = await api("/api/reading/schedule");
  } catch {
    state.readingSchedule = null;
  }
  renderReadingSchedule();
}

// --- Event Wiring ---
function initTaskEvents() {
  // '/' shortcut focuses Quick Capture
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      $("capture-input").focus();
    }
  });

  $("capture-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = $("capture-input").value.trim();
    const bucket = $("capture-bucket").value;
    if (!title) return;
    try {
      await api("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title, bucket }),
      });
      $("capture-input").value = "";
      await loadTasks();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      state.activeTab = tab.dataset.tab;
      renderTasks();
    });
  });

  $("clear-done-btn").addEventListener("click", async () => {
    await api("/api/tasks/clear-done", { method: "POST" });
    await loadTasks();
  });
}

function initLinkEvents() {
  $("toggle-add-link").addEventListener("click", () => {
    $("add-link-form").classList.toggle("hidden");
  });

  $("add-link-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const label = $("link-label").value.trim();
    const url = $("link-url").value.trim();
    const kind = $("link-kind").value;
    const icon = $("link-icon").value.trim() || "🔗";
    await api("/api/links", {
      method: "POST",
      body: JSON.stringify({ label, url, kind, icon }),
    });
    $("add-link-form").reset();
    $("add-link-form").classList.add("hidden");
    await loadLinks();
  });
}

function initTimerEvents() {
  $("focus-mode-btn").addEventListener("click", () => {
    state.focusMode = !state.focusMode;
    document.body.classList.toggle("focus-mode", state.focusMode);
    $("focus-mode-btn").textContent = state.focusMode ? "✕ Exit Focus" : "🎯 Focus Mode";
  });

  $("timer-toggle").addEventListener("click", toggleTimer);
  $("timer-reset").addEventListener("click", () => resetTimer());
  document.querySelectorAll(".timer-presets .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".timer-presets .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      resetTimer(Number(chip.dataset.mins));
    });
  });
}

function initGmailAndReadingEvents() {
  $("gmail-refresh-btn").addEventListener("click", loadGmail);
  $("gmail-setup-btn").addEventListener("click", () => $("gmail-modal").classList.remove("hidden"));
  $("close-gmail-modal").addEventListener("click", () => $("gmail-modal").classList.add("hidden"));
  $("close-gmail-modal-btn").addEventListener("click", () => $("gmail-modal").classList.add("hidden"));

  $("reading-timer-btn").addEventListener("click", () => {
    resetTimer(20);
    toggleTimer();
    showToast("🎧 20-minute reading/audiobook timer started!");
  });

  $("reading-book-btn").addEventListener("click", async () => {
    const slot = state.readingSchedule?.suggestion;
    if (!slot) return;
    const topBook = state.books[0]?.title ? `: ${state.books[0].title}` : "";
    try {
      await api("/api/reading/book-slot", {
        method: "POST",
        body: JSON.stringify({
          start: slot.start,
          end: slot.end,
          title: `🎧 Audiobook Time${topBook}`,
        }),
      });
      showToast(`📅 Booked ${slot.label} on Google Calendar!`);
      await loadReadingSchedule();
    } catch (err) {
      showToast(err.message);
    }
  });
}

function initAuthEvents() {
  $("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("auth-error").classList.add("hidden");
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ pin: $("auth-pin").value }),
      });
      $("auth-overlay").classList.add("hidden");
      await bootData();
    } catch (err) {
      $("auth-error").textContent = err.message;
      $("auth-error").classList.remove("hidden");
    }
  });
}

function initEvents() {
  initTaskEvents();
  initLinkEvents();
  initTimerEvents();
  initGmailAndReadingEvents();
  initAuthEvents();
}

async function bootData() {
  await Promise.all([loadTasks(), loadLinks(), loadGmail(), loadBooks(), loadReadingSchedule()]);
}

async function main() {
  updateClock();
  setInterval(updateClock, 30_000);
  renderTimer();
  initEvents();

  const auth = await api("/api/auth/status");
  if (auth.authRequired && !auth.authenticated) {
    $("auth-overlay").classList.remove("hidden");
    return;
  }
  await bootData();
}

main();
