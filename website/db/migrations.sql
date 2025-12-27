-- Manual rebuild helper. Runtime migrations are applied via src/lib/db.js.
-- Use: sqlite3 db/projects.db < db/migrations.sql

PRAGMA foreign_keys = ON;

-- 0001_create_migrations_table
CREATE TABLE IF NOT EXISTS migrations (
  id TEXT PRIMARY KEY,
  run_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 0002_create_projects_table
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  story TEXT NOT NULL DEFAULT '',
  scenario TEXT NOT NULL DEFAULT '',
  characters TEXT NOT NULL DEFAULT '',
  scenes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 0005_create_projectsettings
CREATE TABLE IF NOT EXISTS projectsettings (
  project TEXT NOT NULL,
  setting TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (project, setting),
  FOREIGN KEY (project) REFERENCES projects(name) ON DELETE CASCADE
);

-- 0009_create_characters_table
CREATE TABLE IF NOT EXISTS characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  prompt TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (project) REFERENCES projects(name) ON DELETE CASCADE
);

-- 0010_create_character_images_table
CREATE TABLE IF NOT EXISTS character_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL,
  url TEXT NOT NULL,
  selected INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

-- 0003_seed_projects
INSERT OR IGNORE INTO projects (name) VALUES
  ('Neon Drift'),
  ('Glass Harbor'),
  ('Starbound');

-- Mark applied migrations for a fresh database
INSERT OR IGNORE INTO migrations (id) VALUES
  ('0001_create_migrations_table'),
  ('0002_create_projects_table'),
  ('0003_seed_projects'),
  ('0004_add_story_to_projects'),
  ('0005_create_projectsettings'),
  ('0006_add_scenario_to_projects'),
  ('0007_add_characters_to_projects'),
  ('0008_add_scenes_to_projects'),
  ('0009_create_characters_table'),
  ('0010_create_character_images_table'),
  ('0011_add_character_name');
