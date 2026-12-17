/**
 * Google Apps Script bridge for FocusHub Gmail Triage.
 *
 * Setup:
 * 1. Create a new project at https://script.google.com
 * 2. Paste this file into Code.gs and change BRIDGE_TOKEN below.
 * 3. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 4. Run:
 *      wrangler secret put GMAIL_BRIDGE_URL
 *      wrangler secret put GMAIL_BRIDGE_TOKEN
 */

const BRIDGE_TOKEN = "CHANGE_ME_TO_A_RANDOM_SECRET";

function isAuthorized(e) {
  const token = e && e.parameter ? e.parameter.token : "";
  return Boolean(BRIDGE_TOKEN) && BRIDGE_TOKEN !== "CHANGE_ME_TO_A_RANDOM_SECRET" && token === BRIDGE_TOKEN;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  if (!isAuthorized(e)) {
    return jsonResponse({ error: "Unauthorized" });
  }

  const action = e && e.parameter ? e.parameter.action : "gmail";
  if (action === "calendar") {
    const today = new Date();
    const events = CalendarApp.getDefaultCalendar().getEventsForDay(today).map((ev) => ({
      title: ev.getTitle(),
      start: ev.getStartTime().toISOString(),
      end: ev.getEndTime().toISOString(),
      allDay: ev.isAllDayEvent(),
    }));
    return jsonResponse({ events });
  }

  const threads = GmailApp.search("in:inbox is:unread", 0, 12);
  const messages = threads.map((thread) => {
    const msg = thread.getMessages()[thread.getMessageCount() - 1];
    return {
      id: msg.getId(),
      threadId: thread.getId(),
      subject: thread.getFirstMessageSubject() || "(No subject)",
      from: msg.getFrom(),
      snippet: msg.getPlainBody().slice(0, 160).replace(/\s+/g, " ").trim(),
      date: msg.getDate().toISOString(),
      unread: thread.isUnread(),
      url: "https://mail.google.com/mail/u/0/#inbox/" + thread.getId(),
    };
  });

  return jsonResponse({ messages });
}

function doPost(e) {
  if (!isAuthorized(e)) {
    return jsonResponse({ error: "Unauthorized" });
  }

  const body = JSON.parse(e.postData.contents || "{}");
  if (body.action === "archive" && body.threadId) {
    const thread = GmailApp.getThreadById(body.threadId);
    if (thread) {
      thread.markRead();
      thread.moveToArchive();
    }
    return jsonResponse({ ok: true });
  }

  if (body.action === "book_reading" && body.start && body.end) {
    const start = new Date(body.start);
    const end = new Date(body.end);
    const title = body.title || "🎧 Audiobook / Reading Time";
    CalendarApp.getDefaultCalendar().createEvent(title, start, end);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: "Unsupported action" });
}
