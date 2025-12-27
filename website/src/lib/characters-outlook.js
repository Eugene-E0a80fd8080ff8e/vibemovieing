import db, { getProjectByName, runMigrations } from './db.js'
import { generateCharacterImages as generateCharacterImagesFromAI } from '../utils/generate-character-images.js'

const DEFAULT_IMAGE_COUNT = 1

const assertProject = (name) => {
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

const mapImage = (row) => ({
  id: row.id,
  characterId: row.character_id,
  url: row.url,
  selected: Boolean(row.selected),
  createdAt: row.created_at,
})

const mapCharacter = (row, imagesByCharacter) => ({
  id: row.id,
  project: row.project,
  name: row.name ?? '',
  prompt: row.prompt ?? '',
  createdAt: row.created_at,
  images: imagesByCharacter.get(row.id) || [],
})

function getCharacterOutlookById(id) {
  runMigrations()
  const row = db
    .prepare(
      `SELECT id, project, name, prompt, created_at
       FROM characters
       WHERE id = ?
       LIMIT 1`
    )
    .get(id)

  if (!row) return null

  const images = db
    .prepare(
      `SELECT id, character_id, url, selected, created_at
       FROM character_images
       WHERE character_id = ?
       ORDER BY datetime(created_at) DESC, id DESC`
    )
    .all(row.id)

  const imagesByCharacter = new Map()
  imagesByCharacter.set(row.id, images.map(mapImage))
  return mapCharacter(row, imagesByCharacter)
}

function listCharactersOutlook(projectName) {
  const project = assertProject(projectName)
  runMigrations()

  const rows = db
    .prepare(
      `SELECT id, project, name, prompt, created_at
       FROM characters
       WHERE project = ?
       ORDER BY datetime(created_at) DESC, id DESC`
    )
    .all(project)

  if (rows.length === 0) {
    return []
  }

  const ids = rows.map((row) => row.id)
  const placeholders = ids.map(() => '?').join(',')
  const imageRows = db
    .prepare(
      `SELECT id, character_id, url, selected, created_at
       FROM character_images
       WHERE character_id IN (${placeholders})
       ORDER BY datetime(created_at) DESC, id DESC`
    )
    .all(...ids)

  const imagesByCharacter = new Map()
  for (const image of imageRows) {
    if (!imagesByCharacter.has(image.character_id)) {
      imagesByCharacter.set(image.character_id, [])
    }
    imagesByCharacter.get(image.character_id).push(mapImage(image))
  }

  return rows.map((row) => mapCharacter(row, imagesByCharacter))
}

function createCharacterOutlook(projectName, { name = '', prompt = '' } = {}) {
  const project = assertProject(projectName)
  runMigrations()

  const info = db
    .prepare(`INSERT INTO characters (project, name, prompt) VALUES (?, ?, ?)`)
    .run(project, String(name ?? ''), String(prompt ?? ''))

  return getCharacterOutlookById(info.lastInsertRowid)
}

function mergeCharactersOutlook(projectName, entries = []) {
  const project = assertProject(projectName)
  runMigrations()

  const normalized = entries
    .map((entry) => ({
      name: String(entry?.name ?? '').trim(),
      prompt: String(entry?.prompt ?? '').trim(),
    }))
    .filter((entry) => entry.name && entry.prompt)

  if (normalized.length === 0) {
    return listCharactersOutlook(project)
  }

  const select = db.prepare(
    `SELECT id
     FROM characters
     WHERE project = ? AND lower(name) = lower(?)
     ORDER BY id
     LIMIT 1`
  )
  const update = db.prepare(
    `UPDATE characters SET name = ?, prompt = ? WHERE id = ?`
  )
  const insert = db.prepare(
    `INSERT INTO characters (project, name, prompt) VALUES (?, ?, ?)`
  )

  const tx = db.transaction(() => {
    for (const entry of normalized) {
      const existing = select.get(project, entry.name)
      if (existing?.id) {
        update.run(entry.name, entry.prompt, existing.id)
      } else {
        insert.run(project, entry.name, entry.prompt)
      }
    }
  })

  tx()

  return listCharactersOutlook(project)
}

function updateCharacterName(characterId, name) {
  runMigrations()
  const info = db
    .prepare(`UPDATE characters SET name = ? WHERE id = ?`)
    .run(String(name ?? ''), characterId)

  if (info.changes === 0) {
    const error = new Error('CHARACTER_NOT_FOUND')
    error.code = 'CHARACTER_NOT_FOUND'
    throw error
  }

  return getCharacterOutlookById(characterId)
}

function updateCharacterPrompt(characterId, prompt) {
  runMigrations()
  const info = db
    .prepare(`UPDATE characters SET prompt = ? WHERE id = ?`)
    .run(String(prompt ?? ''), characterId)

  if (info.changes === 0) {
    const error = new Error('CHARACTER_NOT_FOUND')
    error.code = 'CHARACTER_NOT_FOUND'
    throw error
  }

  return getCharacterOutlookById(characterId)
}

async function generateCharacterImages(
  characterId,
  { prompt, name, count = DEFAULT_IMAGE_COUNT } = {}
) {
  runMigrations()
  const character = getCharacterOutlookById(characterId)
  if (!character) {
    const error = new Error('CHARACTER_NOT_FOUND')
    error.code = 'CHARACTER_NOT_FOUND'
    throw error
  }

  const promptText = String(prompt ?? character.prompt ?? '')
  const nameText = String(name ?? character.name ?? '')
  if (promptText !== character.prompt || nameText !== character.name) {
    db.prepare(`UPDATE characters SET prompt = ?, name = ? WHERE id = ?`).run(
      promptText,
      nameText,
      characterId
    )
  }

  const images = await generateCharacterImagesFromAI({
    prompt: promptText,
    count,
  })

  const insert = db.prepare(
    `INSERT INTO character_images (character_id, url, selected)
     VALUES (?, ?, 0)`
  )

  const insertMany = db.transaction((entries) => {
    for (const url of entries) {
      insert.run(characterId, url)
    }
  })
  insertMany(images)

  return getCharacterOutlookById(characterId)
}

function selectCharacterImage(imageId) {
  runMigrations()
  const row = db
    .prepare(
      `SELECT id, character_id, selected
       FROM character_images
       WHERE id = ?`
    )
    .get(imageId)

  if (!row) {
    const error = new Error('IMAGE_NOT_FOUND')
    error.code = 'IMAGE_NOT_FOUND'
    throw error
  }

  const shouldSelect = row.selected ? 0 : 1
  const tx = db.transaction(() => {
    if (shouldSelect === 1) {
      db.prepare(
        `UPDATE character_images SET selected = 0 WHERE character_id = ?`
      ).run(row.character_id)
    }
    db.prepare(`UPDATE character_images SET selected = ? WHERE id = ?`).run(
      shouldSelect,
      row.id
    )
  })

  tx()

  return getCharacterOutlookById(row.character_id)
}

function removeCharacterImage(imageId) {
  runMigrations()
  const row = db
    .prepare(
      `SELECT id, character_id
       FROM character_images
       WHERE id = ?`
    )
    .get(imageId)

  if (!row) {
    const error = new Error('IMAGE_NOT_FOUND')
    error.code = 'IMAGE_NOT_FOUND'
    throw error
  }

  db.prepare(`DELETE FROM character_images WHERE id = ?`).run(imageId)
  return getCharacterOutlookById(row.character_id)
}

function removeCharacterOutlook(characterId) {
  runMigrations()
  const row = db
    .prepare(
      `SELECT id
       FROM characters
       WHERE id = ?`
    )
    .get(characterId)

  if (!row) {
    const error = new Error('CHARACTER_NOT_FOUND')
    error.code = 'CHARACTER_NOT_FOUND'
    throw error
  }

  db.prepare(`DELETE FROM characters WHERE id = ?`).run(characterId)
}

export {
  listCharactersOutlook,
  createCharacterOutlook,
  mergeCharactersOutlook,
  updateCharacterName,
  updateCharacterPrompt,
  generateCharacterImages,
  selectCharacterImage,
  removeCharacterImage,
  removeCharacterOutlook,
}
