import { getProjectByName, runMigrations } from '../../lib/db.js'
import {
  listCharactersOutlook,
  createCharacterOutlook,
  mergeCharactersOutlook,
  updateCharacterName,
  updateCharacterPrompt,
  generateCharacterImages,
  selectCharacterImage,
  removeCharacterImage,
  removeCharacterOutlook,
} from '../../lib/characters-outlook.js'
import { extractCharactersOutlook } from '../../utils/extract-characters-outlook.js'
import { readBody, sendJson } from '../http.js'

const handleCharactersOutlook = async ({ req, res, pathname, url }) => {
  if (pathname === '/api/characters-outlook') {
    if (req.method === 'GET') {
      const project = url.searchParams.get('project')
      if (!project || !project.trim()) {
        sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
        return true
      }

      try {
        const characters = listCharactersOutlook(project)
        sendJson(res, 200, { characters })
        return true
      } catch (err) {
        if (err?.code === 'PROJECT_NOT_FOUND') {
          sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
          return true
        }
        throw err
      }
    }

    if (req.method === 'POST') {
      const raw = await readBody(req)
      const body = raw ? JSON.parse(raw) : {}
      const project = body?.project
      const name = body?.name ?? ''
      const prompt = body?.prompt ?? ''

      if (!project || !String(project).trim()) {
        sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
        return true
      }

      try {
        const character = createCharacterOutlook(project, { name, prompt })
        sendJson(res, 201, { character })
        return true
      } catch (err) {
        if (err?.code === 'PROJECT_NOT_FOUND') {
          sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
          return true
        }
        throw err
      }
    }

    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
    return true
  }

  if (pathname === '/api/characters-outlook/pull') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const project = body?.project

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
      const charactersText = projectRow.characters || ''
      const extracted = await extractCharactersOutlook({
        charactersText,
      })
      const characters = mergeCharactersOutlook(project, extracted)
      sendJson(res, 200, {
        characters,
        extractedCount: extracted.length,
      })
      return true
    } catch (err) {
      if (err?.code === 'OPENAI_API_KEY_REQUIRED') {
        sendJson(res, 500, { error: 'OPENAI_API_KEY_REQUIRED' })
        return true
      }
      if (err?.code === 'CHARACTERS_REQUIRED') {
        sendJson(res, 400, { error: 'CHARACTERS_REQUIRED' })
        return true
      }
      if (err?.code === 'CHARACTER_PARSE_FAILED') {
        sendJson(res, 422, { error: 'CHARACTER_PARSE_FAILED' })
        return true
      }
      sendJson(res, 500, { error: 'INTERNAL_ERROR' })
      return true
    }
  }

  if (pathname === '/api/characters-outlook/prompt') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const id = Number(body?.id)
    const prompt = body?.prompt ?? ''

    if (!id) {
      sendJson(res, 400, { error: 'CHARACTER_ID_REQUIRED' })
      return true
    }

    try {
      const character = updateCharacterPrompt(id, prompt)
      sendJson(res, 200, { character })
      return true
    } catch (err) {
      if (err?.code === 'CHARACTER_NOT_FOUND') {
        sendJson(res, 404, { error: 'CHARACTER_NOT_FOUND' })
        return true
      }
      throw err
    }
  }

  if (pathname === '/api/characters-outlook/name') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const id = Number(body?.id)
    const name = body?.name ?? ''

    if (!id) {
      sendJson(res, 400, { error: 'CHARACTER_ID_REQUIRED' })
      return true
    }

    try {
      const character = updateCharacterName(id, name)
      sendJson(res, 200, { character })
      return true
    } catch (err) {
      if (err?.code === 'CHARACTER_NOT_FOUND') {
        sendJson(res, 404, { error: 'CHARACTER_NOT_FOUND' })
        return true
      }
      throw err
    }
  }

  if (pathname === '/api/characters-outlook/generate') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const id = Number(body?.id)
    const prompt = body?.prompt ?? ''
    const name = body?.name ?? ''

    if (!id) {
      sendJson(res, 400, { error: 'CHARACTER_ID_REQUIRED' })
      return true
    }

    try {
      const character = await generateCharacterImages(id, { prompt, name })
      sendJson(res, 200, { character })
      return true
    } catch (err) {
      if (err?.code === 'OPENAI_API_KEY_REQUIRED') {
        sendJson(res, 500, { error: 'OPENAI_API_KEY_REQUIRED' })
        return true
      }
      if (err?.code === 'PROMPT_REQUIRED') {
        sendJson(res, 400, { error: 'PROMPT_REQUIRED' })
        return true
      }
      if (err?.code === 'IMAGE_GENERATION_FAILED') {
        sendJson(res, 500, { error: 'IMAGE_GENERATION_FAILED' })
        return true
      }
      if (err?.code === 'CHARACTER_NOT_FOUND') {
        sendJson(res, 404, { error: 'CHARACTER_NOT_FOUND' })
        return true
      }
      const details = err?.response?.data || err?.error || ''
      console.error(
        '[api characters outlook generate] error',
        err?.message || err,
        details
      )
      sendJson(res, 500, {
        error: 'OPENAI_REQUEST_FAILED',
        message: err?.message || 'Image generation failed.',
      })
      return true
    }
  }

  if (pathname === '/api/characters-outlook/select') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const imageId = Number(body?.imageId)

    if (!imageId) {
      sendJson(res, 400, { error: 'IMAGE_ID_REQUIRED' })
      return true
    }

    try {
      const character = selectCharacterImage(imageId)
      sendJson(res, 200, { character })
      return true
    } catch (err) {
      if (err?.code === 'IMAGE_NOT_FOUND') {
        sendJson(res, 404, { error: 'IMAGE_NOT_FOUND' })
        return true
      }
      throw err
    }
  }

  if (pathname === '/api/characters-outlook/remove') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const imageId = Number(body?.imageId)

    if (!imageId) {
      sendJson(res, 400, { error: 'IMAGE_ID_REQUIRED' })
      return true
    }

    try {
      const character = removeCharacterImage(imageId)
      sendJson(res, 200, { character })
      return true
    } catch (err) {
      if (err?.code === 'IMAGE_NOT_FOUND') {
        sendJson(res, 404, { error: 'IMAGE_NOT_FOUND' })
        return true
      }
      throw err
    }
  }

  if (pathname === '/api/characters-outlook/remove-character') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      return true
    }

    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const id = Number(body?.id)

    if (!id) {
      sendJson(res, 400, { error: 'CHARACTER_ID_REQUIRED' })
      return true
    }

    try {
      removeCharacterOutlook(id)
      sendJson(res, 200, { removedId: id })
      return true
    } catch (err) {
      if (err?.code === 'CHARACTER_NOT_FOUND') {
        sendJson(res, 404, { error: 'CHARACTER_NOT_FOUND' })
        return true
      }
      throw err
    }
  }

  return false
}

export { handleCharactersOutlook }
