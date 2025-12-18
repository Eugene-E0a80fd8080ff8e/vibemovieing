import db, { getProjectByName, runMigrations } from './db.js'

const defaultSettings = {
  targetLengthSeconds: '30',
}

const allowedKeys = new Set(Object.keys(defaultSettings))

function assertProject(name) {
  const trimmed = (name || '').trim()
  if (!trimmed) {
    const error = new Error('PROJECT_NAME_REQUIRED')
    error.code = 'PROJECT_NAME_REQUIRED'
    throw error
  }
  const exists = getProjectByName(trimmed)
  if (!exists) {
    const error = new Error('PROJECT_NOT_FOUND')
    error.code = 'PROJECT_NOT_FOUND'
    throw error
  }
  return trimmed
}

function getProjectSettings(projectName) {
  const project = assertProject(projectName)
  runMigrations()

  const rows = db
    .prepare(
      `SELECT setting, value
       FROM projectsettings
       WHERE project = ?`
    )
    .all(project)

  const settings = { ...defaultSettings }
  for (const row of rows) {
    settings[row.setting] = row.value
  }
  if (!settings.targetLengthSeconds && settings.targetLengthMinutes) {
    settings.targetLengthSeconds = settings.targetLengthMinutes
  }
  return settings
}

function saveProjectSettings(projectName, updates = {}) {
  const project = assertProject(projectName)
  runMigrations()

  const pairs = Object.entries(updates).filter(([key]) => allowedKeys.has(key))

  if (pairs.length === 0) {
    return getProjectSettings(project)
  }

  const upsert = db.prepare(`
    INSERT INTO projectsettings (project, setting, value)
    VALUES (?, ?, ?)
    ON CONFLICT(project, setting)
    DO UPDATE SET value = excluded.value
  `)

  const tx = db.transaction(() => {
    for (const [key, value] of pairs) {
      upsert.run(project, key, String(value ?? ''))
    }
  })

  tx()

  return getProjectSettings(project)
}

export { defaultSettings, getProjectSettings, saveProjectSettings }
