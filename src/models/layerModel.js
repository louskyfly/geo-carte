import { uid } from '../utils/id.js'
import { paletteColor } from '../utils/color.js'

export function createLayer({ name = 'Figurés', color = null } = {}) {
  return {
    id: uid('lyr_'),
    name: name || 'Figurés',
    visible: true,
    locked: false,
    opacity: 1,
    color: color || null,
    autoLegend: true,
    figures: [],
  }
}

export function cloneLayer(layer) {
  return {
    ...JSON.parse(JSON.stringify(layer)),
    id: uid('lyr_'),
  }
}

export function accentOf(layer, index) {
  return layer.color || paletteColor(index)
}
