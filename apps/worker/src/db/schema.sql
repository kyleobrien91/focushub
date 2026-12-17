-- D1 Schema for FocusHub

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  bucket TEXT NOT NULL DEFAULT 'inbox',
  source TEXT NOT NULL DEFAULT 'manual',
  source_ref TEXT,
  done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'web',
  icon TEXT NOT NULL DEFAULT '🔗',
  category TEXT NOT NULL DEFAULT 'Quick Links',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  why TEXT NOT NULL,
  synopsis TEXT,
  duration_hint TEXT NOT NULL DEFAULT '~7h audio',
  cover_url TEXT,
  status TEXT NOT NULL DEFAULT 'queued',
  selected_at TEXT
);

-- Seed starter links
INSERT INTO links (label, url, kind, icon, category, sort_order)
SELECT 'Gmail', 'https://mail.google.com', 'web', '📧', 'Daily', 1
WHERE NOT EXISTS (SELECT 1 FROM links);

INSERT INTO links (label, url, kind, icon, category, sort_order)
SELECT 'Google Calendar', 'https://calendar.google.com', 'web', '📅', 'Daily', 2
WHERE NOT EXISTS (SELECT 1 FROM links WHERE label = 'Google Calendar');

INSERT INTO links (label, url, kind, icon, category, sort_order)
SELECT 'Cloudflare Dashboard', 'https://dash.cloudflare.com', 'web', '☁️', 'Dev', 3
WHERE NOT EXISTS (SELECT 1 FROM links WHERE label = 'Cloudflare Dashboard');

INSERT INTO links (label, url, kind, icon, category, sort_order)
SELECT 'System Cleanup (PS)', 'psrun://cleanup', 'psrun', '⚡', 'Local Scripts', 4
WHERE NOT EXISTS (SELECT 1 FROM links WHERE label = 'System Cleanup (PS)');

INSERT INTO links (label, url, kind, icon, category, sort_order)
SELECT 'Dev Workspace Sync (PS)', 'psrun://sync-dev', 'psrun', '🛠️', 'Local Scripts', 5
WHERE NOT EXISTS (SELECT 1 FROM links WHERE label = 'Dev Workspace Sync (PS)');

-- Seed books
INSERT INTO books (title, author, why, duration_hint, cover_url, status, selected_at)
SELECT 'Four Thousand Weeks', 'Oliver Burkeman', 'Anti-hustle time philosophy; calming and great on audio.', '~6h 30m audio', 'https://covers.openlibrary.org/b/id/11990973-M.jpg', 'active', datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM books);

INSERT INTO books (title, author, why, duration_hint, cover_url, status, selected_at)
SELECT 'Project Hail Mary', 'Andy Weir', 'Fast-paced sci-fi widely praised for its audiobook narration.', '~16h audio', 'https://covers.openlibrary.org/b/id/11200092-M.jpg', 'active', datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'Project Hail Mary');

INSERT INTO books (title, author, why, duration_hint, cover_url, status, selected_at)
SELECT 'Atomic Habits', 'James Clear', 'Short, practical chapters on systems over willpower.', '~5h 30m audio', 'https://covers.openlibrary.org/b/id/12539702-M.jpg', 'active', datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'Atomic Habits');

INSERT INTO books (title, author, why, duration_hint, cover_url, status)
SELECT 'How to Keep House While Drowning', 'KC Davis', 'Written for ADHD brains; short, zero-guilt chapters.', '~3h 30m audio', 'https://covers.openlibrary.org/b/id/13778726-M.jpg', 'queued'
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'How to Keep House While Drowning');

INSERT INTO books (title, author, why, duration_hint, cover_url, status)
SELECT 'The Creative Act', 'Rick Rubin', 'Bite-sized chapters you can dip into for 15 minutes.', '~6h audio', 'https://covers.openlibrary.org/b/id/13316390-M.jpg', 'queued'
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'The Creative Act');

INSERT INTO books (title, author, why, duration_hint, cover_url, status)
SELECT 'Stolen Focus', 'Johann Hari', 'Engaging look at attention and reclaiming deep focus.', '~10h audio', 'https://covers.openlibrary.org/b/id/12664855-M.jpg', 'queued'
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'Stolen Focus');

INSERT INTO books (title, author, why, duration_hint, cover_url, status)
SELECT 'Piranesi', 'Susanna Clarke', 'Short, atmospheric mystery (~7h) easy to finish.', '~7h audio', 'https://covers.openlibrary.org/b/id/10226290-M.jpg', 'queued'
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'Piranesi');

INSERT INTO books (title, author, why, duration_hint, cover_url, status)
SELECT 'Slow Productivity', 'Cal Newport', 'Do fewer things, work at a natural pace, obsess over quality.', '~7h audio', 'https://covers.openlibrary.org/b/id/14545976-M.jpg', 'queued'
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'Slow Productivity');