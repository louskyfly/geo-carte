import { createLegendEntry } from '../models/legendEntryModel.js'
import { LayerService } from '../layers/LayerService.js'
import { figCaption } from '../models/figureModel.js'

export const LegendService = {
  addManualEntry(doc, { name, description, symbol }) {
    const entry = createLegendEntry({ name, description, symbol })
    doc.legend.push(entry)
    return entry
  },

  removeEntry(doc, id) {
    const idx = doc.legend.findIndex((e) => e.id === id)
    if (idx === -1) return false
    const [entry] = doc.legend.splice(idx, 1)
    if (entry.autoFigureId) {
      const found = LayerService.findFigure(doc, entry.autoFigureId)
      if (found) found.figure.addToLegend = false
    }
    return true
  },

  updateEntry(doc, id, patch) {
    const entry = doc.legend.find((e) => e.id === id)
    if (!entry) return false
    Object.assign(entry, patch)
    return true
  },

  renameEntry(doc, id, name) {
    const entry = doc.legend.find((e) => e.id === id)
    if (!entry || !name) return false
    entry.name = name
    if (entry.autoFigureId) {
      const found = LayerService.findFigure(doc, entry.autoFigureId)
      if (found) {
        found.figure.legendName = name
        found.figure.meta.title = name
      }
    }
    return true
  },

  moveEntry(doc, id, dir) {
    const idx = doc.legend.findIndex((e) => e.id === id)
    const target = dir === 'up' ? idx - 1 : idx + 1
    if (idx === -1 || target < 0 || target >= doc.legend.length) return false
    const [entry] = doc.legend.splice(idx, 1)
    doc.legend.splice(target, 0, entry)
    return true
  },

  syncAutoEntries(doc) {
    const legend = doc.legend || []
    const autoById = new Map()
    for (const entry of legend) {
      if (entry.autoFigureId) autoById.set(entry.autoFigureId, entry)
    }
    const order = []
    for (const layer of doc.layers) {
      for (const fig of layer.figures || []) {
        if (!fig.addToLegend) continue
        order.push(fig.id)
        let entry = autoById.get(fig.id)
        if (!entry) {
          entry = LayerService.figureToLegendEntry(fig, layer.id)
          legend.push(entry)
          autoById.set(fig.id, entry)
        }
        entry.name = fig.legendName || figCaption(fig)
        entry.symbol = LayerService.figureToLegendEntry(fig, layer.id).symbol
        entry.layerId = layer.id
      }
    }
    const kept = legend.filter((e) => !e.autoFigureId || order.includes(e.autoFigureId))
    const keptAuto = kept.filter((e) => e.autoFigureId)
    const manual = kept.filter((e) => !e.autoFigureId)
    keptAuto.sort((a, b) => order.indexOf(a.autoFigureId) - order.indexOf(b.autoFigureId))
    doc.legend = [...manual, ...keptAuto]
    return doc.legend
  },
}
