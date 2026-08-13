import { uid, now, clone } from '../utils/id.js'
import { createLayer } from './layerModel.js'

export const FORMAT = 'geocarte'
export const VERSION = '1.0'

export function createMapDoc({ name = 'Nouvelle carte', view = null, basemap = null, layers = null } = {}) {
  const t = now()
  return {
    format: FORMAT,
    version: VERSION,
    id: uid('map_'),
    name: name || 'Nouvelle carte',
    createdAt: t,
    updatedAt: t,
    projection: 'EPSG:4326',
    view: view || { center: [2.35, 46.8], zoom: 5.6, rotation: 0 },
    basemap: basemap || { id: 'political' },
    base: { showLabels: true, showBorders: true },
    layers: layers && layers.length ? layers : [createLayer({ name: 'Figurés' })],
    legend: [],
  }
}

export function cloneDoc(doc) {
  const d = clone(doc)
  d.id = uid('map_')
  d.createdAt = now()
  d.updatedAt = now()
  d.name = `${doc.name} (copie)`
  return d
}

export function touchDoc(doc) {
  doc.updatedAt = now()
  return doc
}

export function layerCount(doc) {
  return (doc.layers || []).length
}

export function figureCount(doc) {
  return (doc.layers || []).reduce((n, l) => n + (l.figures || []).length, 0)
}
