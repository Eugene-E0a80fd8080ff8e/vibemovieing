import { createProject, listProjects, runMigrations } from '../../lib/db.js'
import { readBody, sendJson } from '../http.js'

const handleProjects = async ({ req, res, pathname }) => {
  if (pathname !== '/api/projects') return false

  if (req.method === 'GET') {
    runMigrations()
    const projects = listProjects()
    sendJson(res, 200, { projects })
    return true
  }

  if (req.method === 'POST') {
    const raw = await readBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const name = body?.name

    if (!name || !String(name).trim()) {
      sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
      return true
    }

    try {
      runMigrations()
      const project = createProject(String(name))
      sendJson(res, 201, { project })
      return true
    } catch (err) {
      if (err?.code === 'PROJECT_NAME_TAKEN') {
        sendJson(res, 409, { error: 'PROJECT_NAME_TAKEN' })
        return true
      }
      throw err
    }
  }

  sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
  return true
}

export { handleProjects }
