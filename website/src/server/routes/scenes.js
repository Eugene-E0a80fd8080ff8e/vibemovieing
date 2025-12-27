import {
  getProjectByName,
  runMigrations,
  updateProjectScenes,
} from '../../lib/db.js'
import { getProjectSettings } from '../../lib/projectsettings.js'
import { generateScenes } from '../../utils/generate-scenes.js'
import { readBody, sendJson } from '../http.js'

const handleScenes = async ({ req, res, pathname }) => {
  if (pathname !== '/api/scenes') return false

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
    return true
  }

  const raw = await readBody(req)
  const body = raw ? JSON.parse(raw) : {}
  const project = body?.project
  const scenesText = body?.scenes

  if (!project || !String(project).trim()) {
    sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
    return true
  }

  try {
    runMigrations()
    const projectRow = getProjectByName(project)
    if (!projectRow) {
      sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
      return true
    }

    if (typeof scenesText === 'string') {
      const updated = updateProjectScenes(project, scenesText)
      sendJson(res, 200, { project: updated })
      return true
    }

    if (!projectRow.story || !projectRow.story.trim()) {
      sendJson(res, 400, { error: 'STORY_REQUIRED' })
      return true
    }

    const settings = getProjectSettings(project)
    const targetLengthSeconds =
      settings.targetLengthSeconds || settings.targetLengthMinutes || '30'

    const scenes = await generateScenes({
      story: projectRow.story,
      targetLengthSeconds,
    })

    sendJson(res, 200, { scenes })
    return true
  } catch (err) {
    if (err?.code === 'OPENAI_API_KEY_REQUIRED') {
      sendJson(res, 500, { error: 'OPENAI_API_KEY_REQUIRED' })
      return true
    }
    if (err?.code === 'STORY_REQUIRED') {
      sendJson(res, 400, { error: 'STORY_REQUIRED' })
      return true
    }
    if (err?.code === 'PROJECT_NOT_FOUND') {
      sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
      return true
    }
    console.error('[api scenes] error', err)
    sendJson(res, 500, { error: 'INTERNAL_ERROR' })
    return true
  }
}

export { handleScenes }
