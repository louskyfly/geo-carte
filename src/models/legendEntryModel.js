import { uid } from '../utils/id.js'

export function createLegendEntry({ name = '', description = '', symbol = null, autoFigureId = null, layerId = null } = {}) {
  return {
    id: uid('leg_'),
    name,
    description,
    symbol: symbol || { shape: 'square', color: '#4a90d9', strokeColor: '#1e3a5f', opacity: 1 },
    autoFigureId,
    layerId,
  }
}

export function legendSymbolFromFigure(fig) {
  const s = fig.style
  if (fig.kind === 'point') {
    const glyph = SYMBOL_GLYPHS[fig.style.point.symbol] || '\u2B24'
    return { shape: 'glyph', glyph, color: fig.style.point.color, strokeColor: fig.style.point.strokeColor, glyphColor: fig.style.point.glyphColor }
  }
  if (fig.kind === 'circle' || fig.kind === 'polygon' || fig.kind === 'rectangle' || fig.kind === 'hatch' || fig.kind === 'dots') {
    return { shape: 'square', color: s.fill.color, strokeColor: s.stroke.color, pattern: s.fill.pattern, hatch: s.hatch, dot: s.dot }
  }
  if (fig.kind === 'line' || fig.kind === 'arrow' || fig.kind === 'measure') {
    return { shape: 'line', color: s.stroke.color, arrowEnd: s.line ? s.line.arrowEnd : false }
  }
  if (fig.kind === 'text') {
    return { shape: 'text', color: s.text.color, glyph: 'Aa' }
  }
  return { shape: 'square', color: '#999999' }
}

const SYMBOL_GLYPHS = {
  point: '\u2022', city: '\u2B24', capital: '\u2605', port: '\u2693',
  airport: '\u2708', industry: '\u{1F3ED}', monument: '\u{1F3DB}',
  star: '\u2605', square: '\u25A0', triangle: '\u25B2', diamond: '\u25C6',
}
