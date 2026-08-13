import { createFigure } from '../models/figureModel.js'
import { createLayer } from '../models/layerModel.js'
import { createMapDoc } from '../models/mapModel.js'
import { uid } from '../utils/id.js'
import { FORMAT, VERSION } from '../models/mapModel.js'

export function sanitizeMapDoc(doc) {
  if (!doc || typeof doc !== 'object') throw new Error('Document invalide')
  const layers = Array.isArray(doc.layers)
    ? doc.layers.map((layer) => ({
        id: layer.id || uid('lyr_'),
        name: layer.name || 'Figurés',
        visible: layer.visible !== false,
        locked: !!layer.locked,
        opacity: Number.isFinite(layer.opacity) ? layer.opacity : 1,
        color: layer.color || null,
        autoLegend: layer.autoLegend !== false,
        figures: Array.isArray(layer.figures)
          ? layer.figures.map((fig) => ({
              id: fig.id || uid('fig_'),
              kind: fig.kind || 'point',
              geometry: fig.geometry || null,
              radiusMeters: fig.radiusMeters,
              style: fig.style && typeof fig.style === 'object' ? fig.style : {},
              meta: fig.meta && typeof fig.meta === 'object' ? fig.meta : { title: '', description: '' },
              addToLegend: !!fig.addToLegend,
              legendName: fig.legendName || '',
            }))
          : [],
      }))
    : [createLayer()]

  return {
    format: doc.format || FORMAT,
    version: doc.version || VERSION,
    id: doc.id || uid('map_'),
    name: doc.name || 'Carte importée',
    createdAt: doc.createdAt || Date.now(),
    updatedAt: doc.updatedAt || Date.now(),
    projection: doc.projection || 'EPSG:4326',
    view: {
      center: Array.isArray(doc.view && doc.view.center) && doc.view.center.length === 2 ? doc.view.center : [2.35, 46.8],
      zoom: Number.isFinite(doc.view && doc.view.zoom) ? doc.view.zoom : 5.6,
      rotation: doc.view && doc.view.rotation ? doc.view.rotation : 0,
    },
    basemap: doc.basemap && doc.basemap.id ? doc.basemap : { id: 'political' },
    base: {
      showLabels: doc.base && doc.base.showLabels !== false,
      showBorders: doc.base && doc.base.showBorders !== false,
      graticule: !!(doc.base && doc.base.graticule),
    },
    layers,
    legend: Array.isArray(doc.legend)
      ? doc.legend.map((e) => ({
          id: e.id || uid('leg_'),
          name: e.name || '',
          description: e.description || '',
          symbol: e.symbol && typeof e.symbol === 'object' ? e.symbol : { shape: 'square', color: '#4a90d9' },
          autoFigureId: e.autoFigureId || null,
          layerId: e.layerId || null,
        }))
      : [],
    thumbnail: doc.thumbnail || null,
  }
}

export function parseGeoCarte(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Le fichier n\'est pas un JSON valide')
  }
  if (Array.isArray(data)) {
    if (!data.length) throw new Error('Aucune donnée dans le fichier')
    data = data[0]
  }
  if (data.format && data.format !== 'geocarte') {
    throw new Error(`Format non reconnu : ${data.format}`)
  }
  const doc = sanitizeMapDoc(data)
  if (doc.id) doc.id = uid('map_') === doc.id ? doc.id : doc.id
  doc.updatedAt = Date.now()
  return doc
}

export function parseGeoJSON(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Le fichier n\'est pas un JSON valide')
  }
  if (data.type === 'FeatureCollection' && Array.isArray(data.features)) {
    const figures = []
    for (const f of data.features) {
      if (!f || !f.geometry) continue
      figures.push(...featureToFigures(f))
    }
    return { figures, name: data.name || 'Import GeoJSON' }
  }
  if (data.type === 'Feature' && data.geometry) {
    return { figures: featureToFigures(data), name: data.name || 'Import GeoJSON' }
  }
  if (data.type === 'Geometry') {
    return { figures: featureToFigures({ geometry: data }), name: 'Import GeoJSON' }
  }
  throw new Error('GeoJSON non reconnu')
}

function featureToFigures(f) {
  const g = f.geometry
  const props = (f.properties || {}) || {}
  const meta = { title: props.title || props.name || '', description: props.description || '' }
  const style = props.style && typeof props.style === 'object' ? props.style : undefined

  const figures = []
  const add = (kind, geometry, extra) => {
    const fig = createFigure(kind, { geometry, style, meta, text: props.text })
    if (extra) Object.assign(fig, extra)
    if (props.kind) fig.kind = props.kind
    if (props.legend) {
      fig.addToLegend = true
      fig.legendName = props.legend
    }
    figures.push(fig)
  }

  switch (g.type) {
    case 'Point':
      add('point', g)
      if (Number.isFinite(props.radiusMeters)) {
        const fig = figures[figures.length - 1]
        fig.kind = 'circle'
        fig.radiusMeters = props.radiusMeters
      }
      break
    case 'LineString':
      add(props.arrow ? 'arrow' : 'line', g)
      break
    case 'MultiLineString': {
      for (const line of g.coordinates) {
        add(props.arrow ? 'arrow' : 'line', { type: 'LineString', coordinates: line })
      }
      break
    }
    case 'Polygon':
      add(props.pattern || 'polygon', g)
      break
    case 'MultiPolygon':
      add('polygon', g)
      break
    case 'MultiPoint':
      for (const c of g.coordinates) add('point', { type: 'Point', coordinates: c })
      break
    default:
      add('point', g)
  }
  return figures
}

export function importGeoJSONInto(doc, gj, { layerId = null, newLayerName = 'Import' } = {}) {
  const parsed = typeof gj === 'string' ? parseGeoJSON(gj) : { figures: featureCollectionFigures(gj) }
  let layer
  if (layerId) {
    layer = doc.layers.find((l) => l.id === layerId)
  }
  if (!layer) {
    layer = createLayer({ name: parsed.name || newLayerName })
    doc.layers.push(layer)
  }
  for (const fig of parsed.figures) {
    layer.figures.push(fig)
  }
  return { layer, count: parsed.figures.length }
}

function featureCollectionFigures(gj) {
  if (gj && gj.type === 'FeatureCollection' && Array.isArray(gj.features)) {
    const out = []
    for (const f of gj.features) out.push(...featureToFigures(f))
    return out
  }
  if (gj && gj.type === 'Feature') return featureToFigures(gj)
  return []
}

export function importGeoCarteInto(doc, imported) {
  const clean = sanitizeMapDoc(imported)
  const offset = doc.layers.length
  for (let i = 0; i < clean.layers.length; i++) {
    const layer = clean.layers[i]
    layer.name = layer.name || `Import ${i + 1}`
    doc.layers.push(layer)
  }
  for (const entry of clean.legend || []) {
    if (entry.layerId) {
      const idx = clean.layers.findIndex((l) => l.id === entry.layerId)
      if (idx !== -1) entry.layerId = doc.layers[offset + idx].id
    }
    doc.legend.push(entry)
  }
  return { layerCount: clean.layers.length }
}

export function createMapFromGeoCarte(text, name) {
  const doc = parseGeoCarte(text)
  if (name) doc.name = name
  return doc
}

export { createMapDoc }
