import { Readable } from 'node:stream'
import { loadEnv } from 'vite'
import { handleSousChef } from './sousChef.js'

export function sousChefApi() {
  function mount(server) {
    const { GEMINI_API_KEY } = loadEnv(server.config.mode, server.config.envDir, 'GEMINI_')
    server.middlewares.use(async (req, res, next) => {
      if (req.url?.split('?')[0] !== '/api/sous-chef') return next()

      const controller = new AbortController()
      res.once('close', () => controller.abort())
      try {
        const request = new Request('http://localhost/api/sous-chef', {
          method: req.method,
          headers: req.headers,
          ...(req.method === 'POST' ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
          signal: controller.signal,
        })
        const response = await handleSousChef(request, GEMINI_API_KEY)
        if (res.destroyed) return
        res.writeHead(response.status, Object.fromEntries(response.headers))
        res.end(await response.text())
      } catch (error) {
        if (!res.destroyed) next(error)
      }
    })
  }

  return {
    name: 'smartpantry-sous-chef-api',
    configureServer: mount,
    configurePreviewServer: mount,
  }
}
