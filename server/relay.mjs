// Relais Gun minimal qui sert aussi le build statique de l'app (dist/).
// Les appareils de la classe se synchronisent via <hote>/gun :
// la synchro ne dépend plus d'aucun relais public.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Gun from 'gun'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const DEFAULT_DATA = fileURLToPath(new URL('./data/relay', import.meta.url))

const MIME = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.geojson': 'application/geo+json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
}

export function createRelayServer({ dist = DIST, gunFile = DEFAULT_DATA, base = '' } = {}) {
  const gunDir = path.dirname(gunFile)
  if (gunFile && !fs.existsSync(gunDir)) {
    try { fs.mkdirSync(gunDir, { recursive: true }) } catch (e) { /* stockage optionnel */ }
  }
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent((req.url || '/').split('?')[0])
    if (p === '/') p = '/index.html'
    const file = path.resolve(dist, '.' + p)
    if (!fs.existsSync(file) || !file.startsWith(path.resolve(dist))) {
      res.writeHead(404)
      res.end('not found')
      return
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  Gun({ web: server, file: gunFile })
  return server
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  const port = Number(process.env.PORT) || 4175
  const server = createRelayServer()
  server.listen(port, () => {
    console.log(`App + relais Gun prêts sur http://localhost:${port}`)
    console.log(`Points de synchro : http://localhost:${port}/gun`)
  })
}
