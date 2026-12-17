import { tasksStore } from "./state/tasks.js";
import { linksStore } from "./state/links.js";
import { booksStore } from "./state/books.js";
import { gmailStore } from "./state/gmail.js";
import { readingStore } from "./state/reading.js";
import { uiStore } from "./state/ui.js";
import { api } from "./api/client.js";
import { Header } from "./components/header/Header.js";
import { CaptureBar } from "./components/capture/CaptureBar.js";
import { Top3List } from "./components/tasks/Top3List.js";
import { TaskTabs } from "./components/tasks/TaskTabs.js";
import { TaskList } from "./components/tasks/TaskList.js";
import { LinksGrid } from "./components/links/LinksGrid.js";
import { AddLinkForm } from "./components/links/AddLinkForm.js";
import { GmailList } from "./components/gmail/GmailList.js";
import { BooksList } from "./components/books/BooksList.js";
import { ReadingNudge } from "./components/books/ReadingNudge.js";
import { AuthModal } from "./components/modals/AuthModal.js";
import { GmailSetupModal } from "./components/modals/GmailSetupModal.js";
import { Toast } from "./components/toast/Toast.js";

export async function mountApp() {
  const auth = await api.auth.status();
  if (auth.authRequired && !auth.authenticated) {
    new AuthModal(document.getElementById("app")!).mount();
    return;
  }

  const root = document.getElementById("app")!;
  root.innerHTML = `
    <div class="app-shell">
      <header id="header"></header>
      <div id="capture"></div>
      <main class="grid">
        <div class="col-main">
          <section id="top3" class="card focus-card"></section>
          <section id="tasks" class="card secondary-panel"></section>
          <section id="books" class="card secondary-panel"></section>
        </div>
        <div class="col-side secondary-panel">
          <section id="links" class="card"></section>
          <section id="gmail" class="card"></section>
        </div>
      </main>
      <div id="toast"></div>
      <div id="modals"></div>
    </div>
  `;

  new Header(document.getElementById("header")!).mount();
  new CaptureBar(document.getElementById("capture")!).mount();
  new Top3List(document.getElementById("top3")!).mount();
  new TaskTabs(document.querySelector("#tasks .card-header .tabs")!).mount();
  new TaskList(document.getElementById("tasks")!).mount();
  new LinksGrid(document.getElementById("links")!).mount();
  new GmailList(document.getElementById("gmail")!).mount();
  new BooksList(document.getElementById("books")!).mount();
  new ReadingNudge(document.querySelector("#books .reading-nudge")!).mount();
  new Toast(document.getElementById("toast")!).mount();
  new AuthModal(document.getElementById("modals")!).mount();
  new GmailSetupModal(document.getElementById("modals")!).mount();

  await loadAllData();
}

async function loadAllData() {
  const [tasks, links, gmail, books, reading] = await Promise.all([
    api.tasks.list(),
    api.links.list(),
    api.gmail.list(),
    api.books.list(),
    api.reading.schedule(),
  ]);
  tasksStore.setTasks(tasks.tasks);
  linksStore.setLinks(links.links);
  gmailStore.setGmail(gmail);
  booksStore.setBooks(books.books);
  readingStore.setSchedule(reading);
}