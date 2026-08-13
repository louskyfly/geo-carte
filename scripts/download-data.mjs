import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'public', 'data')
await mkdir(outDir, { recursive: true })

const BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
const FILES = {
  'ne_110m_admin_0_countries.geojson': 'world-countries.geojson',
  'ne_110m_populated_places.geojson': 'world-cities.geojson',
  'ne_110m_lakes.geojson': 'world-lakes.geojson',
  'ne_110m_rivers_lake_centerlines.geojson': 'world-rivers.geojson',
}

let failed = 0
for (const [src, dst] of Object.entries(FILES)) {
  const url = BASE + src
  const out = join(outDir, dst)
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const buf = Buffer.from(await res.arrayBuffer())
    await writeFile(out, buf)
    console.log(`OK ${dst} -> ${buf.length} bytes`)
  } catch (err) {
    failed++
    console.log(`FAIL ${dst}: ${err.message}`)
  }
}
process.exit(failed ? 1 : 0)
