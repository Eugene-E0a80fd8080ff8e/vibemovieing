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
    createdAt: row.created_at,
  }

function listProjects() {
  const rows = db
    .prepare(
      `SELECT id, name, created_at
       FROM projects
       ORDER BY datetime(created_at) DESC, id DESC`
    )
    .all()
  return rows.map(mapProject)
}

function getProjectById(id) {
  const row = db
    .prepare(
      `SELECT id, name, created_at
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
      `SELECT id, name, created_at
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

db.runMigrations = runMigrations
db.listProjects = listProjects
db.getProjectById = getProjectById
db.getProjectByName = getProjectByName
db.createProject = createProject

export { db, runMigrations, listProjects, getProjectById, getProjectByName, createProject }
export default db
