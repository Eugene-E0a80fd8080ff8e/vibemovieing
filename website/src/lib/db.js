/* eslint-env node */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(__dirname, '../../db')
fs.mkdirSync(dataDir, { recursive: true })

const dbPath = path.join(dataDir, 'projects.db')
const db = new Database(dbPath)

const migrations = [
  {
    id: '0001_create_migrations_table',
    sql: `
      CREATE TABLE IF NOT EXISTS migrations (
        id TEXT PRIMARY KEY,
        run_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
  {
    id: '0002_create_projects_table',
    sql: `
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
  {
    id: '0003_seed_projects',
    sql: `
      INSERT OR IGNORE INTO projects (name) VALUES
        ('Neon Drift'),
        ('Glass Harbor'),
        ('Starbound');
    `,
  },
  {
    id: '0004_add_story_to_projects',
    sql: `
      ALTER TABLE projects ADD COLUMN story TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    id: '0005_create_projectsettings',
    sql: `
      CREATE TABLE IF NOT EXISTS projectsettings (
        project TEXT NOT NULL,
        setting TEXT NOT NULL,
        value TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (project, setting),
        FOREIGN KEY (project) REFERENCES projects(name) ON DELETE CASCADE
      );
    `,
  },
  {
    id: '0006_add_scenario_to_projects',
    sql: `
      ALTER TABLE projects ADD COLUMN scenario TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    id: '0007_add_characters_to_projects',
    sql: `
      ALTER TABLE projects ADD COLUMN characters TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    id: '0008_add_scenes_to_projects',
    sql: `
      ALTER TABLE projects ADD COLUMN scenes TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    id: '0009_create_characters_table',
    sql: `
      CREATE TABLE IF NOT EXISTS characters (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project TEXT NOT NULL,
        prompt TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (project) REFERENCES projects(name) ON DELETE CASCADE
      );
    `,
  },
  {
    id: '0010_create_character_images_table',
    sql: `
      CREATE TABLE IF NOT EXISTS character_images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        character_id INTEGER NOT NULL,
        url TEXT NOT NULL,
        selected INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
      );
    `,
  },
  {
    id: '0011_add_character_name',
    sql: `
      ALTER TABLE characters ADD COLUMN name TEXT NOT NULL DEFAULT '';
    `,
  },
]

function runMigrations(database = db) {
  const hasMigrationsTable = database
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='migrations'")
    .get()

  const applied = new Set(
    hasMigrationsTable
      ? database.prepare('SELECT id FROM migrations').all().map((row) => row.id)
      : []
  )

  for (const migration of migrations) {
    if (applied.has(migration.id)) continue
    database.exec(migration.sql)
    database
      .prepare("INSERT INTO migrations (id, run_at) VALUES (?, datetime('now'))")
      .run(migration.id)
  }
}

runMigrations()

const mapProject = (row) =>
  row && {
    id: row.id,
    name: row.name,
    story: row.story ?? '',
    scenario: row.scenario ?? '',
    characters: row.characters ?? '',
    scenes: row.scenes ?? '',
    createdAt: row.created_at,
  }

function listProjects() {
  const rows = db
    .prepare(
      `SELECT id, name, story, scenario, characters, scenes, created_at
       FROM projects
       ORDER BY datetime(created_at) DESC, id DESC`
    )
    .all()
  return rows.map(mapProject)
}

function getProjectById(id) {
  const row = db
    .prepare(
      `SELECT id, name, story, scenario, characters, scenes, created_at
       FROM projects
       WHERE id = ?
       LIMIT 1`
    )
    .get(id)
  return mapProject(row)
}

function getProjectByName(name) {
  const row = db
    .prepare(
      `SELECT id, name, story, scenario, characters, scenes, created_at
       FROM projects
       WHERE name = ?
       LIMIT 1`
    )
    .get(name)
  return mapProject(row)
}

function createProject(name) {
  const trimmed = name.trim()
  if (!trimmed) {
    const error = new Error('PROJECT_NAME_REQUIRED')
    error.code = 'PROJECT_NAME_REQUIRED'
    throw error
  }

  try {
    const info = db
      .prepare(`INSERT INTO projects (name) VALUES (?)`)
      .run(trimmed)
    return getProjectById(info.lastInsertRowid)
  } catch (err) {
    if (String(err?.message || '').includes('UNIQUE')) {
      const error = new Error('PROJECT_NAME_TAKEN')
      error.code = 'PROJECT_NAME_TAKEN'
      throw error
    }
    throw err
  }
}

function updateProjectStory(name, story) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    const error = new Error('PROJECT_NAME_REQUIRED')
    error.code = 'PROJECT_NAME_REQUIRED'
    throw error
  }

  const info = db
    .prepare(`UPDATE projects SET story = ? WHERE name = ?`)
    .run(story ?? '', trimmedName)

  if (info.changes === 0) {
    const error = new Error('PROJECT_NOT_FOUND')
    error.code = 'PROJECT_NOT_FOUND'
    throw error
  }

  return getProjectByName(trimmedName)
}

function updateProjectScenario(name, scenario) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    const error = new Error('PROJECT_NAME_REQUIRED')
    error.code = 'PROJECT_NAME_REQUIRED'
    throw error
  }

  const info = db
    .prepare(`UPDATE projects SET scenario = ? WHERE name = ?`)
    .run(scenario ?? '', trimmedName)

  if (info.changes === 0) {
    const error = new Error('PROJECT_NOT_FOUND')
    error.code = 'PROJECT_NOT_FOUND'
    throw error
  }

  return getProjectByName(trimmedName)
}

function updateProjectCharacters(name, characters) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    const error = new Error('PROJECT_NAME_REQUIRED')
    error.code = 'PROJECT_NAME_REQUIRED'
    throw error
  }

  const info = db
    .prepare(`UPDATE projects SET characters = ? WHERE name = ?`)
    .run(characters ?? '', trimmedName)

  if (info.changes === 0) {
    const error = new Error('PROJECT_NOT_FOUND')
    error.code = 'PROJECT_NOT_FOUND'
    throw error
  }

  return getProjectByName(trimmedName)
}

function updateProjectScenes(name, scenes) {
  const trimmedName = name.trim()
  if (!trimmedName) {
    const error = new Error('PROJECT_NAME_REQUIRED')
    error.code = 'PROJECT_NAME_REQUIRED'
    throw error
  }

  const info = db
    .prepare(`UPDATE projects SET scenes = ? WHERE name = ?`)
    .run(scenes ?? '', trimmedName)

  if (info.changes === 0) {
    const error = new Error('PROJECT_NOT_FOUND')
    error.code = 'PROJECT_NOT_FOUND'
    throw error
  }

  return getProjectByName(trimmedName)
}

db.runMigrations = runMigrations
db.listProjects = listProjects
db.getProjectById = getProjectById
db.getProjectByName = getProjectByName
db.createProject = createProject
db.updateProjectStory = updateProjectStory
db.updateProjectScenario = updateProjectScenario
db.updateProjectCharacters = updateProjectCharacters
db.updateProjectScenes = updateProjectScenes

export {
  db,
  runMigrations,
  listProjects,
  getProjectById,
  getProjectByName,
  createProject,
  updateProjectStory,
  updateProjectScenario,
  updateProjectCharacters,
  updateProjectScenes,
}
export default db
