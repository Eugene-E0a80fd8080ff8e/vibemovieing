import { getProjectSettings, saveProjectSettings } from '../../lib/projectsettings.js'
import { readBody, sendJson } from '../http.js'

const handleSettings = async ({ req, res, pathname, url }) => {
  if (pathname !== '/api/settings') return false

  if (req.method === 'GET') {
    const project = url.searchParams.get('project')
    if (!project || !project.trim()) {
      sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
      return true
    }

    try {
      const settings = getProjectSettings(project)
      sendJson(res, 200, { settings })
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
    const settings = body?.settings || {}

    if (!project || !String(project).trim()) {
      sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
      return true
    }

    try {
      const saved = saveProjectSettings(project, settings)
      sendJson(res, 200, { settings: saved })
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

export { handleSettings }
