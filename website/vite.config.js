import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import {
  createProject,
  listProjects,
  runMigrations,
  updateProjectStory,
} from './src/lib/db.js'
import {
  getProjectSettings,
  saveProjectSettings,
} from './src/lib/projectsettings.js'

const attachApiRoutes = (middlewares) => {
  const sendJson = (res, status, payload) => {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(payload))
  }

  const readBody = (req) =>
    new Promise((resolve, reject) => {
      let data = ''
      req.on('data', (chunk) => {
        data += chunk
        // Simple guardrail to prevent oversized bodies
        if (data.length > 1e6) {
          req.destroy()
          reject(new Error('Payload too large'))
        }
      })
      req.on('end', () => resolve(data))
      req.on('error', reject)
    })

  middlewares.use(async (req, res, next) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const pathname = url.pathname
    if (
      pathname !== '/api/projects' &&
      pathname !== '/api/story' &&
      pathname !== '/api/settings'
    ) {
      return next()
    }

    try {
      if (pathname === '/api/projects') {
        if (req.method === 'GET') {
          runMigrations()
          const projects = listProjects()
          return sendJson(res, 200, { projects })
        }

        if (req.method === 'POST') {
          const raw = await readBody(req)
          const body = raw ? JSON.parse(raw) : {}
          const name = body?.name

          if (!name || !String(name).trim()) {
            return sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
          }

          try {
            runMigrations()
            const project = createProject(String(name))
            return sendJson(res, 201, { project })
          } catch (err) {
            if (err?.code === 'PROJECT_NAME_TAKEN') {
              return sendJson(res, 409, { error: 'PROJECT_NAME_TAKEN' })
            }
            throw err
          }
        }

          return sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      }

      if (pathname === '/api/story') {
        if (req.method !== 'POST') {
          return sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
        }

        const raw = await readBody(req)
        const body = raw ? JSON.parse(raw) : {}
        const name = body?.name
        const story = body?.story

        if (!name || !String(name).trim()) {
          return sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
        }

        try {
          runMigrations()
          const project = updateProjectStory(String(name), String(story ?? ''))
          return sendJson(res, 200, { project })
        } catch (err) {
          if (err?.code === 'PROJECT_NOT_FOUND') {
            return sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
          }
          throw err
        }
      }

      if (pathname === '/api/settings') {
        if (req.method === 'GET') {
          const project = url.searchParams.get('project')
          if (!project || !project.trim()) {
            return sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
          }

          try {
            const settings = getProjectSettings(project)
            return sendJson(res, 200, { settings })
          } catch (err) {
            if (err?.code === 'PROJECT_NOT_FOUND') {
              return sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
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
            return sendJson(res, 400, { error: 'PROJECT_NAME_REQUIRED' })
          }

          try {
            const saved = saveProjectSettings(project, settings)
            return sendJson(res, 200, { settings: saved })
          } catch (err) {
            if (err?.code === 'PROJECT_NOT_FOUND') {
              return sendJson(res, 404, { error: 'PROJECT_NOT_FOUND' })
            }
            throw err
          }
        }

        return sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' })
      }
    } catch (err) {
      console.error('[api] error', err)
      return sendJson(res, 500, { error: 'INTERNAL_ERROR' })
    }
  })
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'vibemovieing-api',
      configureServer(server) {
        attachApiRoutes(server.middlewares)
      },
      configurePreviewServer(server) {
        attachApiRoutes(server.middlewares)
      },
    },
  ],
})
