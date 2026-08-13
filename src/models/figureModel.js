import { uid } from '../utils/id.js'

export const SYMBOLS = {
  point: { glyph: '\u2022', label: 'Point' },
  city: { glyph: '\u2B24', label: 'Ville' },
  capital: { glyph: '\u2605', label: 'Capitale' },
  port: { glyph: '\u2693', label: 'Port' },
  airport: { glyph: '\u2708', label: 'A\u00E9roport' },
  industry: { glyph: '\u{1F3ED}', label: 'Site industriel' },
  monument: { glyph: '\u{1F3DB}', label: 'Monument' },
  star: { glyph: '\u2605', label: '\u00C9toile' },
  square: { glyph: '\u25A0', label: 'Carr\u00E9' },
  triangle: { glyph: '\u25B2', label: 'Triangle' },
  diamond: { glyph: '\u25C6', label: 'Losange' },
  compass: { glyph: '\u{1F9ED}', label: 'Boussole' },
  mountain: { glyph: '\u{26F0}', label: 'Montagne' },
}

export const HATCH_TYPES = {
  horizontal: { label: 'Horizontales' },
  vertical: { label: 'Verticales' },
  diagonal: { label: 'Diagonales' },
  diagonalReverse: { label: 'Diagonales inversées' },
  cross: { label: 'Croisées' },
}

export const DASH_TYPES = {
  solid: { label: 'Continu' },
  dashed: { label: 'Tirets' },
  dotted: { label: 'Pointillés' },
}

export const STYLE_DEFAULTS = {
  fill: { color: '#4a90d9', opacity: 0.25, pattern: null },
  stroke: { color: '#1e3a5f', width: 2.5, opacity: 1, dash: 'solid' },
  point: {
    shape: 'circle', size: 12, color: '#e5533c',
    strokeColor: '#ffffff', strokeWidth: 2, opacity: 1, rotation: 0,
    symbol: 'point', glyph: '\u2B24', glyphColor: '#ffffff', glyphSize: 13, halo: true,
  },
  circle: { radiusMeters: 40000 },
  line: { arrowStart: false, arrowEnd: true, headSize: 18 },
  hatch: { type: 'diagonal', color: '#111111', width: 2, spacing: 8, opacity: 0.85 },
  dot: { radius: 2, spacing: 12, color: '#111111', opacity: 0.9 },
  text: {
    content: 'Texte', size: 22,
    family: '-apple-system, "Helvetica Neue", Arial, sans-serif',
    bold: false, italic: false, color: '#111111', align: 'center',
    background: 'rgba(255,255,255,0.7)', halo: '#ffffff', haloWidth: 3,
  },
  measure: { color: '#c0392b', width: 2 },
}

const KIND_DEFAULTS = {
  point: () => ({ point: { ...STYLE_DEFAULTS.point } }),
  circle: () => ({ circle: { ...STYLE_DEFAULTS.circle }, fill: { ...STYLE_DEFAULTS.fill }, stroke: { ...STYLE_DEFAULTS.stroke } }),
  line: () => ({ stroke: { ...STYLE_DEFAULTS.stroke }, line: { ...STYLE_DEFAULTS.line, arrowStart: false, arrowEnd: false } }),
  arrow: () => ({ stroke: { ...STYLE_DEFAULTS.stroke }, line: { ...STYLE_DEFAULTS.line, arrowStart: false, arrowEnd: true } }),
  polygon: () => ({ fill: { ...STYLE_DEFAULTS.fill }, stroke: { ...STYLE_DEFAULTS.stroke } }),
  rectangle: () => ({ fill: { ...STYLE_DEFAULTS.fill }, stroke: { ...STYLE_DEFAULTS.stroke } }),
  hatch: () => ({
    fill: { ...STYLE_DEFAULTS.fill, color: '#ffffff', opacity: 0, pattern: 'hatch' },
    stroke: { ...STYLE_DEFAULTS.stroke, color: '#111111', width: 1, opacity: 1 },
    hatch: { ...STYLE_DEFAULTS.hatch },
  }),
  dots: () => ({
    fill: { ...STYLE_DEFAULTS.fill, color: '#ffffff', opacity: 0, pattern: 'dots' },
    stroke: { ...STYLE_DEFAULTS.stroke, color: '#111111', width: 1, opacity: 1 },
    dot: { ...STYLE_DEFAULTS.dot },
  }),
  text: () => ({ text: { ...STYLE_DEFAULTS.text } }),
  measure: () => ({ stroke: { ...STYLE_DEFAULTS.stroke, color: '#c0392b', width: 2 }, measure: { ...STYLE_DEFAULTS.measure } }),
}

export function createFigure(kind, { geometry = null, style = {}, meta = {}, text = null } = {}) {
  const base = KIND_DEFAULTS[kind] ? KIND_DEFAULTS[kind]() : {}
  return {
    id: uid('fig_'),
    kind,
    geometry,
    radiusMeters: kind === 'circle' ? 40000 : undefined,
    style: {
      ...base,
      ...JSON.parse(JSON.stringify(style)),
      text: kind === 'text' && text != null
        ? { ...(base.text || {}), ...JSON.parse(JSON.stringify(style.text || {})), content: String(text) }
        : base.text,
    },
    meta: { title: '', description: '', ...meta },
    addToLegend: false,
    legendName: '',
  }
}

export function figureStyleDefaults(kind) {
  return KIND_DEFAULTS[kind] ? KIND_DEFAULTS[kind]() : {}
}

export function figCaption(fig) {
  if (fig.legendName) return fig.legendName
  if (fig.kind === 'text') return fig.style.text.content || 'Texte'
  if (fig.meta && fig.meta.title) return fig.meta.title
  const kinds = {
    point: 'Point', circle: 'Cercle', line: 'Ligne', arrow: 'Flèche',
    polygon: 'Surface', rectangle: 'Rectangle', hatch: 'Hachures',
    dots: 'Pointillés', text: 'Texte', measure: 'Mesure',
  }
  return kinds[fig.kind] || 'Figure'
}
