import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { PNG } from 'pngjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'public', 'icons')
await mkdir(outDir, { recursive: true })

const PALETTE = [
  [10, 132, 255],
  [94, 92, 230],
  [175, 82, 222],
]

function makeIcon(size) {
  const png = new PNG({ width: size, height: size })
  const S = size
  const r = S * 0.22
  const cx = S * 0.5
  const cy = S * 0.42
  const pinR = S * 0.24
  const triBase = S * 0.14
  const triLen = S * 0.30

  const grad = (x, y) => {
    const px = (x + 0.5) / S
    const py = (y + 0.5) / S
    const t = Math.min(1, Math.max(0, (px + py) / 2))
    const i = Math.min(2, Math.floor(t * 3))
    const f = (t * 3) - i
    const c1 = PALETTE[i]
    const c2 = PALETTE[Math.min(2, i + 1)]
    return [
      Math.round(c1[0] + (c2[0] - c1[0]) * f),
      Math.round(c1[1] + (c2[1] - c1[1]) * f),
      Math.round(c1[2] + (c2[2] - c1[2]) * f),
    ]
  }

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const [r0, g0, b0] = grad(x, y)
      // rounded rect mask
      const dx = Math.max(Math.abs(x - cx) - (S / 2 - r), 0)
      const dy = Math.max(Math.abs(y - cy) - (S / 2 - r), 0)
      const inside = Math.hypot(dx, dy) <= r

      if (inside) {
        const idx = (S * y + x) << 2
        png.data[idx] = r0
        png.data[idx + 1] = g0
        png.data[idx + 2] = b0
        png.data[idx + 3] = 255
      } else {
        const idx = (S * y + x) << 2
        png.data[idx] = 0
        png.data[idx + 1] = 0
        png.data[idx + 2] = 0
        png.data[idx + 3] = 0
      }
    }
  }

  // white pin: circle + triangle, anti-aliased via supersample
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (S * y + x) << 2
      if (png.data[idx + 3] === 0) continue
      let hit = 0
      const steps = 2
      for (let sy = 0; sy < steps; sy++) {
        for (let sx = 0; sx < steps; sx++) {
          const fx = x + (sx + 0.5) / steps
          const fy = y + (sy + 0.5) / steps
          const d = Math.hypot(fx - cx, fy - cy)
          const inCircle = d <= pinR
          const inTriangle =
            fx >= cx - triBase &&
            fx <= cx + triBase &&
            fy >= cy &&
            fy <= cy + triLen &&
            Math.abs(fx - cx) <= triBase * (1 - (fy - cy) / triLen)
          if (inCircle || inTriangle) hit++
        }
      }
      const a = hit / (steps * steps)
      const base = png.data[idx + 3] / 255
      png.data[idx] = Math.round(255 * a + png.data[idx] * (1 - a))
      png.data[idx + 1] = Math.round(255 * a + png.data[idx + 1] * (1 - a))
      png.data[idx + 2] = Math.round(255 * a + png.data[idx + 2] * (1 - a))
      png.data[idx + 3] = 255
      void base
    }
  }

  // inner circle accent (hole)
  const holeR = pinR * 0.38
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (S * y + x) << 2
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
      if (d <= holeR) {
        const [r1, g1, b1] = grad(x, y)
        png.data[idx] = r1
        png.data[idx + 1] = g1
        png.data[idx + 2] = b1
        png.data[idx + 3] = 255
      }
    }
  }

  return PNG.sync.write(png)
}

await writeFile(join(outDir, 'icon-192.png'), makeIcon(192))
await writeFile(join(outDir, 'icon-512.png'), makeIcon(512))
await writeFile(join(outDir, 'apple-touch-icon.png'), makeIcon(180))
await writeFile(join(outDir, 'favicon.png'), makeIcon(64))
console.log('icons generated')
