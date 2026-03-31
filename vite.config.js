import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Dev middleware that runs Vercel-style serverless handlers locally
function vercelApiPlugin() {
  return {
    name: 'vercel-api-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) return next()

        // Load env vars into process.env for the handlers
        const env = loadEnv('development', process.cwd(), '')
        Object.assign(process.env, env)

        const route = req.url.split('?')[0] // e.g. /api/get-slots
        // Whitelist valid API endpoints to prevent path traversal
        const allowedEndpoints = [
          'get-slots', 'create-contact', 'create-opportunity',
          'update-opportunity', 'book-appointment', 'get-appointment',
          'cancel-appointment', 'save-booking-link', 'get-lead-status',
          'create-checkout', 'get-ns-quote', 'verify-payment',
        ]
        const endpoint = route.replace('/api/', '')
        if (!allowedEndpoints.includes(endpoint)) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Not found' }))
          return
        }
        const filePath = `./api/${endpoint}.js`

        try {
          // Bust module cache so changes are picked up
          const fullPath = new URL(filePath, import.meta.url).href
          const mod = await import(fullPath + '?t=' + Date.now())
          const handler = mod.default

          // Parse JSON body for POST/PUT requests (max 1MB)
          if (req.method === 'POST' || req.method === 'PUT') {
            const chunks = []
            let size = 0
            for await (const chunk of req) {
              size += chunk.length
              if (size > 1024 * 1024) {
                res.statusCode = 413
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Payload too large' }))
                return
              }
              chunks.push(chunk)
            }
            req.body = JSON.parse(Buffer.concat(chunks).toString())
          }

          await handler(req, {
            status(code) { res.statusCode = code; return this },
            json(data) {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(data))
            },
          })
        } catch (e) {
          console.error('API error:', e)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Internal server error' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), vercelApiPlugin()],
})
