import { describe, it, expect } from 'vitest'
import { createMapDoc, cloneDoc, figureCount, layerCount, FORMAT, VERSION } from '../src/models/mapModel.js'
import { createLayer, cloneLayer } from '../src/models/layerModel.js'
import { createFigure, figCaption, figureStyleDefaults } from '../src/models/figureModel.js'
import { createLegendEntry, legendSymbolFromFigure } from '../src/models/legendEntryModel.js'
import { LayerService } from '../src/layers/LayerService.js'
import { LegendService } from '../src/legend/LegendService.js'
import { createFromTemplate, TEMPLATES } from '../src/services/TemplateService.js'
import { SearchService } from '../src/services/SearchService.js'

describe('Création de carte', () => {
  it('crée une carte avec valeurs par défaut (format, couche "Figurés", vue France)', () => {
    const doc = createMapDoc()
    expect(doc.format).toBe(FORMAT)
    expect(doc.version).toBe(VERSION)
    expect(doc.id).toMatch(/^map_/)
    expect(doc.name).toBe('Nouvelle carte')
    expect(doc.layers).toHaveLength(1)
    expect(doc.layers[0].name).toBe('Figurés')
    expect(doc.layers[0].figures).toEqual([])
    expect(doc.legend).toEqual([])
    expect(doc.view.center).toEqual([2.35, 46.8])
    expect(doc.basemap.id).toBe('political')
    expect(layerCount(doc)).toBe(1)
    expect(figureCount(doc)).toBe(0)
  })

  it('crée une carte nommée avec vue et couches personnalisées', () => {
    const layer = createLayer({ name: 'Villes' })
    const doc = createMapDoc({ name: 'Monde', view: { center: [0, 20], zoom: 1.8 }, layers: [layer] })
    expect(doc.name).toBe('Monde')
    expect(doc.layers[0].name).toBe('Villes')
    expect(doc.view.zoom).toBe(1.8)
  })

  it('clone une carte avec un nouvel identifiant et le suffixe "(copie)"', () => {
    const doc = createMapDoc({ name: 'Carte A' })
    const copy = cloneDoc(doc)
    expect(copy.id).not.toBe(doc.id)
    expect(copy.name).toBe('Carte A (copie)')
    expect(copy.layers).toHaveLength(doc.layers.length)
  })

  it('crée un calque avec ses propriétés par défaut et le clone avec nouvel id', () => {
    const layer = createLayer({ name: 'Relief' })
    expect(layer.id).toMatch(/^lyr_/)
    expect(layer.visible).toBe(true)
    expect(layer.locked).toBe(false)
    expect(layer.opacity).toBe(1)
    expect(layer.autoLegend).toBe(true)
    const copy = cloneLayer(layer)
    expect(copy.id).not.toBe(layer.id)
    expect(copy.name).toBe('Relief')
  })
})

describe('Création de figurés', () => {
  const kinds = ['point', 'circle', 'line', 'arrow', 'polygon', 'rectangle', 'hatch', 'dots', 'text', 'measure']
  it.each(kinds)('crée un figuré de type %s avec un identifiant unique', (kind) => {
    const fig = createFigure(kind)
    expect(fig.id).toMatch(/^fig_/)
    expect(fig.kind).toBe(kind)
    expect(fig.addToLegend).toBe(false)
    expect(fig.meta.title).toBe('')
  })

  it('initialise les styles par défaut propres à chaque type', () => {
    const fig = createFigure('point')
    expect(fig.style.point.size).toBe(12)
    const circle = createFigure('circle')
    expect(circle.radiusMeters).toBe(40000)
    expect(circle.style.fill.color).toBeDefined()
    const arrow = createFigure('arrow')
    expect(arrow.style.line.arrowEnd).toBe(true)
    expect(arrow.style.line.arrowStart).toBe(false)
  })

  it('gère le contenu du figuré texte', () => {
    const fig = createFigure('text', { text: 'Bonjour' })
    expect(fig.style.text.content).toBe('Bonjour')
    const noText = createFigure('text')
    expect(noText.style.text.content).toBe('Texte')
  })

  it('fournit une légende par défaut via figCaption', () => {
    expect(figCaption(createFigure('arrow'))).toBe('Flèche')
    const fig = createFigure('point', { meta: { title: 'Ma ville' } })
    expect(figCaption(fig)).toBe('Ma ville')
  })

  it('privilégie legendName dans figCaption (renommage)', () => {
    const text = createFigure('text', { text: 'Bonjour' })
    text.legendName = 'Mon texte'
    expect(figCaption(text)).toBe('Mon texte')
    const point = createFigure('point', { meta: { title: 'Ville' } })
    point.legendName = 'Lyon'
    expect(figCaption(point)).toBe('Lyon')
  })

  it('dérive le symbole de légende depuis le figuré', () => {
    const point = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    expect(legendSymbolFromFigure(point).shape).toBe('glyph')
    const polygon = createFigure('polygon')
    expect(legendSymbolFromFigure(polygon).shape).toBe('square')
    const line = createFigure('line')
    expect(legendSymbolFromFigure(line).shape).toBe('line')
    const text = createFigure('text')
    expect(legendSymbolFromFigure(text).shape).toBe('text')
  })

  it('crée une entrée de légende manuelle', () => {
    const entry = createLegendEntry({ name: 'Frontière', description: 'Limite d’état' })
    expect(entry.id).toMatch(/^leg_/)
    expect(entry.name).toBe('Frontière')
    expect(entry.symbol.shape).toBe('square')
  })

  it('renvoie les défauts de style demandés', () => {
    expect(figureStyleDefaults('circle').circle.radiusMeters).toBe(40000)
  })
})

describe('Services de couches', () => {
  it('ajoute, renomme et supprime une couche', () => {
    const doc = createMapDoc()
    const lyr = LayerService.addLayer(doc, 'Villes')
    expect(doc.layers).toHaveLength(2)
    LayerService.renameLayer(doc, lyr.id, 'Villes de France')
    expect(doc.layers[1].name).toBe('Villes de France')
    expect(LayerService.removeLayer(doc, lyr.id)).toBe(true)
    expect(doc.layers).toHaveLength(1)
    expect(LayerService.removeLayer(doc, 'inexistant')).toBe(false)
  })

  it('duplique une couche avec ses figurés et un nouvel id', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    LayerService.addFigure(doc, lyr.id, fig)
    const copy = LayerService.duplicateLayer(doc, lyr.id)
    expect(copy.id).not.toBe(lyr.id)
    expect(doc.layers).toHaveLength(2)
    expect(doc.layers[1].figures).toHaveLength(1)
    expect(doc.layers[1].figures[0].geometry.coordinates).toEqual([2, 48])
  })

  it('déplace une couche vers le haut et le bas', () => {
    const doc = createMapDoc()
    const a = doc.layers[0]
    const b = LayerService.addLayer(doc, 'B')
    const c = LayerService.addLayer(doc, 'C')
    expect(LayerService.moveLayer(doc, c.id, 'up')).toBe(true)
    expect(doc.layers.map((l) => l.name)).toEqual(['Figurés', 'C', 'B'])
    expect(LayerService.moveLayer(doc, a.id, 'up')).toBe(false)
    expect(LayerService.moveLayer(doc, c.id, 'down')).toBe(true)
    expect(doc.layers.map((l) => l.name)).toEqual(['Figurés', 'B', 'C'])
  })

  it('gère visibilité, verrouillage, opacité, couleur et légende auto', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    LayerService.setLayerVisible(doc, lyr.id, false)
    LayerService.setLayerLocked(doc, lyr.id, true)
    LayerService.setLayerOpacity(doc, lyr.id, 0.5)
    LayerService.setLayerColor(doc, lyr.id, '#123456')
    LayerService.setLayerAutoLegend(doc, lyr.id, false)
    expect(lyr.visible).toBe(false)
    expect(lyr.locked).toBe(true)
    expect(lyr.opacity).toBe(0.5)
    expect(lyr.color).toBe('#123456')
    expect(lyr.autoLegend).toBe(false)
    LayerService.setLayerOpacity(doc, lyr.id, 5)
    expect(lyr.opacity).toBe(1)
  })
})

describe('Services de figurés', () => {
  it('ajoute et retrouve un figuré dans une couche', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2.35, 48.85] } })
    LayerService.addFigure(doc, lyr.id, fig)
    expect(lyr.figures).toHaveLength(1)
    const found = LayerService.findFigure(doc, fig.id)
    expect(found.figure).toBe(fig)
    expect(found.layer).toBe(lyr)
    expect(LayerService.getActiveLayer(doc, 'inexistant').id).toBe(lyr.id)
  })

  it('supprime un figuré et son entrée de légende associée', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    LayerService.addFigure(doc, lyr.id, fig)
    LayerService.setFigureLegend(doc, lyr.id, fig.id, true, 'Cap')
    LegendService.syncAutoEntries(doc)
    expect(doc.legend).toHaveLength(1)
    expect(LayerService.removeFigure(doc, lyr.id, fig.id)).toBe(true)
    expect(doc.legend).toHaveLength(0)
    expect(lyr.figures).toHaveLength(0)
  })

  it('duplique et déplace un figuré', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const a = createFigure('point', { geometry: { type: 'Point', coordinates: [1, 1] } })
    const b = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 2] } })
    LayerService.addFigure(doc, lyr.id, a)
    LayerService.addFigure(doc, lyr.id, b)
    const dup = LayerService.duplicateFigure(doc, lyr.id, a.id)
    expect(dup.id).not.toBe(a.id)
    expect(lyr.figures).toHaveLength(3)
    expect(LayerService.moveFigure(doc, lyr.id, a.id, 'up')).toBe(false)
    expect(LayerService.moveFigure(doc, lyr.id, a.id, 'down')).toBe(true)
    expect(lyr.figures[0].id).toBe(b.id)
  })

  it('met à jour géométrie, style (fusion profonde) et métadonnées', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    LayerService.addFigure(doc, lyr.id, fig)
    LayerService.updateFigureGeometry(doc, lyr.id, fig.id, { type: 'Point', coordinates: [3, 49] })
    expect(fig.geometry.coordinates).toEqual([3, 49])
    LayerService.updateFigureStyle(doc, lyr.id, fig.id, { point: { size: 30 } })
    expect(fig.style.point.size).toBe(30)
    expect(fig.style.point.color).toBeDefined()
    LayerService.updateFigureMeta(doc, lyr.id, fig.id, { title: 'Titre' })
    expect(fig.meta.title).toBe('Titre')
  })
})

describe('Services de légende', () => {
  it('synchronise automatiquement les entrées depuis les figurés marqués', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const a = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    const b = createFigure('polygon')
    LayerService.addFigure(doc, lyr.id, a)
    LayerService.addFigure(doc, lyr.id, b)
    LayerService.setFigureLegend(doc, lyr.id, a.id, true, 'Capitale')
    LegendService.syncAutoEntries(doc)
    expect(doc.legend).toHaveLength(1)
    expect(doc.legend[0].autoFigureId).toBe(a.id)
    expect(doc.legend[0].name).toBe('Capitale')
    expect(doc.legend[0].layerId).toBe(lyr.id)
  })

  it('renomme une entrée automatique en persistant sur le figuré', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    LayerService.addFigure(doc, lyr.id, fig)
    LayerService.setFigureLegend(doc, lyr.id, fig.id, true, 'Capitale')
    LegendService.syncAutoEntries(doc)
    const entry = doc.legend[0]
    LegendService.renameEntry(doc, entry.id, 'Lyon')
    expect(entry.name).toBe('Lyon')
    expect(fig.legendName).toBe('Lyon')
    expect(fig.meta.title).toBe('Lyon')
    LegendService.syncAutoEntries(doc)
    expect(doc.legend[0].name).toBe('Lyon')
    expect(LegendService.renameEntry(doc, 'inexistant', 'X')).toBe(false)
    expect(LegendService.renameEntry(doc, entry.id, '')).toBe(false)
  })

  it('retire les entrées automatiques devenues obsolètes et préserve les manuelles', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    LayerService.addFigure(doc, lyr.id, fig)
    LayerService.setFigureLegend(doc, lyr.id, fig.id, true)
    LegendService.syncAutoEntries(doc)
    const manual = LegendService.addManualEntry(doc, { name: 'Manuelle', description: '' })
    expect(doc.legend).toHaveLength(2)
    lyr.figures = []
    LegendService.syncAutoEntries(doc)
    expect(doc.legend).toHaveLength(1)
    expect(doc.legend[0].id).toBe(manual.id)
  })

  it('met à jour et déplace une entrée', () => {
    const doc = createMapDoc()
    const e1 = LegendService.addManualEntry(doc, { name: 'A' })
    const e2 = LegendService.addManualEntry(doc, { name: 'B' })
    LegendService.updateEntry(doc, e1.id, { description: 'desc' })
    expect(doc.legend[0].description).toBe('desc')
    LegendService.moveEntry(doc, e2.id, 'up')
    expect(doc.legend[0].name).toBe('B')
    LegendService.removeEntry(doc, e1.id)
    expect(doc.legend).toHaveLength(1)
  })
})

describe('Modèles et recherche', () => {
  it('crée une carte depuis un modèle de carte', () => {
    const doc = createFromTemplate(TEMPLATES[0], 'Ma France')
    expect(doc.name).toBe('Ma France')
    expect(doc.view.center).toEqual([2.4, 46.8])
    expect(doc.view.zoom).toBe(5.9)
    expect(doc.layers).toHaveLength(1)
  })

  it('recherche des lieux par nom avec priorité', () => {
    const res = SearchService.search('Paris', 5)
    expect(res.length).toBeGreaterThan(0)
    expect(res[0].name).toBe('Paris')
    expect(res[0].lon).toBeCloseTo(2.35, 1)
  })

  it('recherche par pays et renvoie une liste limitée', () => {
    const res = SearchService.search('Espagne')
    expect(res.length).toBeGreaterThan(0)
    expect(res.every((p) => p.country === 'Espagne')).toBe(true)
    const limited = SearchService.search('France', 3)
    expect(limited.length).toBeLessThanOrEqual(3)
  })

  it('renvoie une liste vide sans requête', () => {
    expect(SearchService.search('')).toEqual([])
  })
})
