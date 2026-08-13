export function hexToRgba(hex, alpha = 1) {
  let h = String(hex || '#000000').trim().replace(/^#/, '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h, 16)
  if (Number.isNaN(n)) return `rgba(0,0,0,${alpha})`
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r},${g},${b},${alpha})`
}

export function rgbaToHex(rgba) {
  const m = String(rgba || '').match(/rgba?\(([^)]+)\)/)
  if (!m) return '#000000'
  const parts = m[1].split(',').map((p) => parseFloat(p.trim()))
  const r = Math.round(parts[0] || 0)
  const g = Math.round(parts[1] || 0)
  const b = Math.round(parts[2] || 0)
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function withAlpha(rgba, alpha) {
  return rgba.replace(/[\d.]+\)$/, `${alpha})`)
}

export function isDarkColor(hex) {
  let h = String(hex || '#000').replace(/^#/, '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h, 16)
  if (Number.isNaN(n)) return false
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (0.299 * r + 0.587 * g + 0.114 * b) < 140
}

const LAYER_PALETTE = [
  '#0a84ff', '#30d158', '#ff9f0a', '#ff375f', '#bf5af2',
  '#64d2ff', '#ffd60a', '#ff453a', '#5e5ce6', '#66d4cf',
]

export function paletteColor(i) {
  return LAYER_PALETTE[i % LAYER_PALETTE.length]
}

export function randomAccent() {
  return LAYER_PALETTE[Math.floor(Math.random() * LAYER_PALETTE.length)]
}
