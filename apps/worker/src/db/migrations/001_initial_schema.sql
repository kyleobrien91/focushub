-- Initial schema for FocusHub
-- This migration creates the core tables without seed data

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