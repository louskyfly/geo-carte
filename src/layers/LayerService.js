import { createLayer, cloneLayer } from '../models/layerModel.js'
import { createFigure, figCaption } from '../models/figureModel.js'
import { createLegendEntry, legendSymbolFromFigure } from '../models/legendEntryModel.js'
import { uid, clone } from '../utils/id.js'

function findLayer(doc, layerId) {
  return (doc.layers || []).find((l) => l.id === layerId)
}

export const LayerService = {
  getLayer(doc, layerId) {
    return findLayer(doc, layerId)
  },

  getActiveLayer(doc, activeLayerId) {
    return findLayer(doc, activeLayerId) || (doc.layers || [])[0] || null
  },

  addLayer(doc, name = 'Figurés') {
    const layer = createLayer({ name })
    doc.layers.push(layer)
    return layer
  },

  removeLayer(doc, layerId) {
    const idx = doc.layers.findIndex((l) => l.id === layerId)
    if (idx === -1) return false
    doc.layers.splice(idx, 1)
    doc.legend = (doc.legend || []).filter((e) => e.layerId !== layerId)
    return true
  },

  renameLayer(doc, layerId, name) {
    const layer = findLayer(doc, layerId)
    if (layer) layer.name = name
  },

  duplicateLayer(doc, layerId) {
    const layer = findLayer(doc, layerId)
    if (!layer) return null
    const copy = cloneLayer(layer)
    const idx = doc.layers.findIndex((l) => l.id === layerId)
    doc.layers.splice(idx + 1, 0, copy)
    return copy
  },

  moveLayer(doc, layerId, dir) {
    const idx = doc.layers.findIndex((l) => l.id === layerId)
    const target = dir === 'up' ? idx - 1 : idx + 1
    if (idx === -1 || target < 0 || target >= doc.layers.length) return false
    const [layer] = doc.layers.splice(idx, 1)
    doc.layers.splice(target, 0, layer)
    return true
  },

  setLayerVisible(doc, layerId, visible) {
    const layer = findLayer(doc, layerId)
    if (layer) layer.visible = visible
  },

  setLayerLocked(doc, layerId, locked) {
    const layer = findLayer(doc, layerId)
    if (layer) layer.locked = locked
  },

  setLayerOpacity(doc, layerId, opacity) {
    const layer = findLayer(doc, layerId)
    if (layer) layer.opacity = Math.max(0, Math.min(1, opacity))
  },

  setLayerColor(doc, layerId, color) {
    const layer = findLayer(doc, layerId)
    if (layer) layer.color = color
  },

  setLayerAutoLegend(doc, layerId, on) {
    const layer = findLayer(doc, layerId)
    if (layer) layer.autoLegend = on
  },

  // ----- figures -----
  addFigure(doc, layerId, figure) {
    const layer = findLayer(doc, layerId)
    if (!layer) return null
    if (!figure.id) figure.id = uid('fig_')
    layer.figures.push(figure)
    return figure
  },

  removeFigure(doc, layerId, figId) {
    const layer = findLayer(doc, layerId)
    if (!layer) return false
    const idx = layer.figures.findIndex((f) => f.id === figId)
    if (idx === -1) return false
    layer.figures.splice(idx, 1)
    doc.legend = (doc.legend || []).filter((e) => e.autoFigureId !== figId)
    return true
  },

  getFigure(doc, layerId, figId) {
    const layer = findLayer(doc, layerId)
    return layer ? (layer.figures || []).find((f) => f.id === figId) : null
  },

  findFigure(doc, figId) {
    for (const layer of doc.layers || []) {
      const fig = (layer.figures || []).find((f) => f.id === figId)
      if (fig) return { figure: fig, layer }
    }
    return null
  },

  updateFigureGeometry(doc, layerId, figId, geom, radiusMeters) {
    const fig = this.getFigure(doc, layerId, figId)
    if (!fig) return
    fig.geometry = geom
    if (radiusMeters != null) fig.radiusMeters = radiusMeters
  },

  updateFigureStyle(doc, layerId, figId, patch) {
    const fig = this.getFigure(doc, layerId, figId)
    if (!fig) return
    fig.style = deepMerge(fig.style, clone(patch))
  },

  updateFigureMeta(doc, layerId, figId, meta) {
    const fig = this.getFigure(doc, layerId, figId)
    if (!fig) return
    Object.assign(fig.meta, meta)
  },

  setFigureLegend(doc, layerId, figId, on, name) {
    const fig = this.getFigure(doc, layerId, figId)
    if (!fig) return
    fig.addToLegend = on
    if (name) fig.legendName = name
  },

  duplicateFigure(doc, layerId, figId) {
    const fig = this.getFigure(doc, layerId, figId)
    if (!fig) return null
    const copy = clone(fig)
    copy.id = uid('fig_')
    this.addFigure(doc, layerId, copy)
    return copy
  },

  moveFigure(doc, layerId, figId, dir) {
    const layer = findLayer(doc, layerId)
    if (!layer) return false
    const idx = layer.figures.findIndex((f) => f.id === figId)
    const target = dir === 'up' ? idx - 1 : idx + 1
    if (idx === -1 || target < 0 || target >= layer.figures.length) return false
    const [fig] = layer.figures.splice(idx, 1)
    layer.figures.splice(target, 0, fig)
    return true
  },

  figureToLegendEntry(fig, layerId) {
    return createLegendEntry({
      name: fig.legendName || figCaption(fig),
      symbol: legendSymbolFromFigure(fig),
      autoFigureId: fig.id,
      layerId,
    })
  },
}

export function deepMerge(target, patch) {
  for (const key of Object.keys(patch || {})) {
    const tv = target[key]
    const pv = patch[key]
    if (pv && typeof pv === 'object' && !Array.isArray(pv) && tv && typeof tv === 'object' && !Array.isArray(tv)) {
      deepMerge(tv, pv)
    } else {
      target[key] = pv
    }
  }
  return target
}
