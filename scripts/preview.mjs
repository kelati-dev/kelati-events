/**
 * Serves the built site from out/, but reads events.json straight from public/,
 * so event edits show up without another build. Design changes still need one.
 */
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import handler from 'serve-handler'

if (!existsSync('out/index.html')) {
  console.error('Nothing to preview yet. Run "npm run build" first.')
  process.exit(1)
}
const port = Number(process.env.PORT) || 4173
createServer((req, res) => {
  const live = req.url.split('?')[0] === '/events.json'
  return handler(req, res, {
    public: live ? 'public' : 'out',
    trailingSlash: !live,
    headers: [{ source: 'events.json', headers: [{ key: 'Cache-Control', value: 'no-store' }] }],
  })
}).on('error', (error) => {
  console.error(error.code === 'EADDRINUSE'
    ? `Port ${port} is already in use. Stop the other preview with Ctrl+C, then try again.` : error.message)
  process.exit(1)
}).listen(port, () => console.log(`Preview: http://localhost:${port}  (stop with Ctrl+C)`))
