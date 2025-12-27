import { sendJson } from './http.js'
import { apiHandlers } from './routes/index.js'

const apiPaths = new Set([
  '/api/projects',
  '/api/story',
  '/api/settings',
  '/api/scenario',
  '/api/characters',
  '/api/scenes',
])

const apiPrefixes = ['/api/characters-outlook']

const attachApiRoutes = (middlewares) => {
  middlewares.use(async (req, res, next) => {
    const url = new URL(req.url || '/', 'http://localhost')
    const pathname = url.pathname

    const isApiPath =
      apiPaths.has(pathname) ||
      apiPrefixes.some((prefix) => pathname.startsWith(prefix))

    if (!isApiPath) {
      return next()
    }

    try {
      for (const handler of apiHandlers) {
        const handled = await handler({ req, res, url, pathname })
        if (handled) return
      }
      return next()
    } catch (err) {
      console.error('[api] error', err)
      return sendJson(res, 500, { error: 'INTERNAL_ERROR' })
    }
  })
}

export { attachApiRoutes }
