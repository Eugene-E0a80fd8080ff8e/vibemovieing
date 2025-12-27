import { runMigrations, updateProjectStory } from '../../lib/db.js'
import { readBody, sendJson } from '../http.js'

const handleStory = async ({ req, res, pathname }) => {
  if (pathname !== '/api/story') return false

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
    return true
  }

  const raw = await readBody(req)
  const body = raw ? JSON.parse(raw) : {}
  const name = body?.name
  const story = body?.story

  if (!name || !String(name).trim()) {
    sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
    return true
  }

  try {
    runMigrations()
    const project = updateProjectStory(String(name), String(story ?? ''))
    sendJson(res, 200, { project })
    return true
  } catch (err) {
    if (err?.code === 'PROJECT_NOT_FOUND') {
      sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
      return true
    }
    throw err
  }
}

export { handleStory }
