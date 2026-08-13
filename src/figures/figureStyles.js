import Style from 'ol/style/Style'
import Fill from 'ol/style/Fill'
import Stroke from 'ol/style/Stroke'
import Text from 'ol/style/Text'
import CircleStyle from 'ol/style/Circle'
import RegularShape from 'ol/style/RegularShape'
import Point from 'ol/geom/Point'
import { figToOlGeometry, measureLength } from '../utils/geojson.js'
import { SYMBOLS } from '../models/figureModel.js'
import { hexToRgba } from '../utils/color.js'
import { formatKm } from '../utils/format.js'

const patternCache = new Map()

function rgba(color, opacity) {
  return hexToRgba(color, opacity == null ? 1 : opacity)
}

function strokeOf(s) {
  const dash = s.dash === 'dashed' ? [8, 6] : s.dash === 'dotted' ? [2, 6] : null
  return new Stroke({
    color: rgba(s.color, s.opacity),
    width: s.width,
    lineDash: dash,
  })
}

export function getPattern(fig) {
  const fill = fig.style.fill || {}
  if (fill.pattern === 'hatch') return hatchPattern(fig.style.hatch)
  if (fill.pattern === 'dots') return dotsPattern(fig.style.dot)
  return null
}

function keyOf(obj) {
  return JSON.stringify(obj)
}

export function hatchPattern(h) {
  const hh = h || {}
  const spacing = Math.max(2, hh.spacing || 8)
  const width = hh.width || 2
  const color = rgba(hh.color || '#111111', hh.opacity == null ? 0.85 : hh.opacity)
  const type = hh.type || 'diagonal'
  const angle = ((hh.angle || (type === 'diagonal' ? 45 : type === 'diagonalReverse' ? -45 : 0)) * Math.PI) / 180
  const key = `${type}|${spacing}|${width}|${color}|${angle.toFixed(3)}`
  if (patternCache.has(key)) return patternCache.get(key)
  const size = Math.ceil(Math.max(spacing * 2, 32))
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, size, size)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  const center = size / 2
  const draw = (rot) => {
    ctx.save()
    ctx.translate(center, center)
    ctx.rotate(rot)
    ctx.translate(-center, -center)
    if (type === 'horizontal') {
      for (let y = -size; y < size * 2; y += spacing) {
        ctx.beginPath(); ctx.moveTo(-size, y); ctx.lineTo(size * 2, y); ctx.stroke()
      }
    } else if (type === 'vertical') {
      for (let x = -size; x < size * 2; x += spacing) {
        ctx.beginPath(); ctx.moveTo(x, -size); ctx.lineTo(x, size * 2); ctx.stroke()
      }
    } else {
      for (let d = -size; d < size * 2; d += spacing) {
        ctx.beginPath(); ctx.moveTo(d - size, 0 - size); ctx.lineTo(d + size, 0 + size); ctx.stroke()
      }
    }
    ctx.restore()
  }
  if (type === 'cross') {
    draw(0)
    draw(Math.PI / 2)
  } else {
    draw(angle)
  }
  const pattern = ctx.createPattern(canvas, 'repeat')
  patternCache.set(key, pattern)
  return pattern
}

export function dotsPattern(d) {
  const dd = d || {}
  const radius = dd.radius || 2
  const spacing = Math.max(4, dd.spacing || 12)
  const color = rgba(dd.color || '#111111', dd.opacity == null ? 0.9 : dd.opacity)
  const key = `${radius}|${spacing}|${color}`
  if (patternCache.has(key)) return patternCache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = spacing * 2
  canvas.height = spacing * 2
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(spacing, spacing, radius, 0, Math.PI * 2)
  ctx.fill()
  const pattern = ctx.createPattern(canvas, 'repeat')
  patternCache.set(key, pattern)
  return pattern
}

function pointStyle(fig) {
  const p = fig.style.point || {}
  const styles = []
  const size = p.size || 12
  const color = rgba(p.color || '#e5533c', p.opacity == null ? 1 : p.opacity)
  const stroke = new Stroke({ color: rgba(p.strokeColor || '#ffffff', 1), width: p.strokeWidth || 2 })
  const symbol = p.symbol || 'point'
  if (SYMBOLS[symbol] && symbol !== 'point' && symbol !== 'circle') {
    const glyph = p.glyph || SYMBOLS[symbol].glyph
    styles.push(new Style({
      image: new CircleStyle({ radius: size / 2 + 2, fill: new Fill({ color }), stroke }),
      zIndex: 2,
    }))
    styles.push(new Style({
      text: new Text({
        text: glyph,
        font: `${p.glyphSize || size}px -apple-system, "Helvetica Neue", Arial, sans-serif`,
        fill: new Fill({ color: rgba(p.glyphColor || '#ffffff', 1) }),
        textAlign: 'center',
        textBaseline: 'middle',
      }),
      zIndex: 3,
    }))
  } else {
    let image
    const rotation = ((p.rotation || 0) * Math.PI) / 180
    if (p.shape === 'circle' || !p.shape) {
      image = new CircleStyle({ radius: size / 2, fill: new Fill({ color }), stroke })
    } else {
      const cfg = { circle: 0, square: 4, triangle: 3, diamond: 4, star: 5 }
      const points = cfg[p.shape] || 4
      image = new RegularShape({
        points,
        radius: size / 2,
        radius2: p.shape === 'star' ? size / 4 : undefined,
        angle: p.shape === 'square' ? Math.PI / 4 : 0,
        fill: new Fill({ color }),
        stroke,
        rotation,
      })
    }
    styles.push(new Style({ image, zIndex: 2 }))
  }
  return styles
}

function fillStyleFor(fig) {
  const fill = fig.style.fill || {}
  const pattern = getPattern(fig)
  if (pattern) return new Fill({ color: pattern })
  return new Fill({ color: rgba(fill.color || '#4a90d9', fill.opacity == null ? 0.25 : fill.opacity) })
}

function polygonStyle(fig) {
  const s = fig.style
  const styles = [new Style({ fill: fillStyleFor(fig), zIndex: 1 })]
  if (s.stroke && s.stroke.width > 0) styles.push(new Style({ stroke: strokeOf(s.stroke), zIndex: 2 }))
  return styles
}

function lineArrowStyles(fig, feature) {
  const s = fig.style
  const styles = [new Style({ stroke: strokeOf(s.stroke), zIndex: 1 })]
  const geom = feature ? feature.getGeometry() : figToOlGeometry(fig)
  if (geom && geom.getType() === 'LineString') {
    const coords = geom.getCoordinates()
    const arrow = s.line || {}
    const headColor = s.stroke.color
    if (arrow.arrowEnd && coords.length >= 2) {
      const a = coords[coords.length - 2]
      const b = coords[coords.length - 1]
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
      styles.push(arrowHeadStyle(b, angle, arrow.headSize || 18, headColor, s.stroke))
    }
    if (arrow.arrowStart && coords.length >= 2) {
      const a = coords[0]
      const b = coords[1]
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI
      styles.push(arrowHeadStyle(a, angle, arrow.headSize || 18, headColor, s.stroke))
    }
  }
  return styles
}

function arrowHeadStyle(point, rotation, headSize, color, stroke) {
  return new Style({
    geometry: new Point(point),
    image: new RegularShape({
      points: 3,
      radius: headSize,
      fill: new Fill({ color: rgba(color, stroke.opacity == null ? 1 : stroke.opacity) }),
      stroke: new Stroke({ color: rgba(color, 1), width: 1 }),
      rotation,
    }),
    zIndex: 3,
  })
}

function textStyle(fig, feature) {
  const t = fig.style.text || {}
  const text = (t.content != null ? String(t.content) : 'Texte') || ' '
  const font = `${t.italic ? 'italic ' : ''}${t.bold ? 'bold ' : ''}${t.size || 20}px ${t.family || '-apple-system, "Helvetica Neue", Arial, sans-serif'}`
  const styles = [new Style({
    text: new Text({
      text,
      font,
      fill: new Fill({ color: rgba(t.color || '#111111', 1) }),
      stroke: t.halo ? new Stroke({ color: rgba(t.halo || '#ffffff', 1), width: t.haloWidth || 3 }) : null,
      backgroundFill: t.background ? new Fill({ color: t.background }) : null,
      padding: t.background ? [3, 5, 3, 5] : null,
      textAlign: t.align || 'center',
      offsetY: -(t.size || 20) / 2,
    }),
    zIndex: 5,
  })]
  void feature
  return styles
}

function measureStyle(fig, feature) {
  const s = fig.style
  const styles = [new Style({ stroke: strokeOf(s.stroke), zIndex: 1 })]
  const geom = feature ? feature.getGeometry() : figToOlGeometry(fig)
  if (geom && geom.getType() === 'LineString') {
    const len = measureLength(geom)
    const coords = geom.getCoordinates()
    const mid = coords.length ? coords[Math.floor(coords.length / 2)] : null
    if (mid) {
      styles.push(new Style({
        text: new Text({
          text: formatKm(len),
          font: '13px -apple-system, "Helvetica Neue", Arial, sans-serif',
          fill: new Fill({ color: rgba(s.stroke.color, 1) }),
          stroke: new Stroke({ color: 'rgba(255,255,255,0.9)', width: 3 }),
          offsetY: 14,
        }),
        geometry: new Point(mid),
        zIndex: 4,
      }))
    }
  }
  return styles
}

export function stylesFor(fig, feature) {
  switch (fig.kind) {
    case 'point': return pointStyle(fig)
    case 'circle': return polygonStyle(fig)
    case 'polygon':
    case 'rectangle':
    case 'hatch':
    case 'dots':
      return polygonStyle(fig)
    case 'line':
    case 'arrow':
      return lineArrowStyles(fig, feature)
    case 'text': return textStyle(fig, feature)
    case 'measure': return measureStyle(fig, feature)
    default: return polygonStyle(fig)
  }
}

export function figureStyleFn(fig) {
  return (feature, resolution) => {
    void resolution
    return stylesFor(fig, feature)
  }
}

export const SELECTION_STYLE = [
  new Style({
    stroke: new Stroke({ color: '#0a84ff', width: 3, lineDash: [6, 4] }),
    fill: new Fill({ color: 'rgba(10,132,255,0.12)' }),
    zIndex: 200,
  }),
]
