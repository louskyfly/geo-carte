import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { store } from '../src/state/store.js'
import { createMapDoc } from '../src/models/mapModel.js'
import { createFigure } from '../src/models/figureModel.js'
import { LayerService } from '../src/layers/LayerService.js'
import { getDraft, deleteDraft } from '../src/storage/StorageService.js'

beforeEach(() => {
  store.doc = null
  store.undoStack = []
  store.redoStack = []
  store.selectedFigureId = null
  store.dirty = false
  store.saving = false
})

afterEach(async () => {
  if (store.doc) await deleteDraft(store.doc.id)
})

describe('Historique (undo / redo)', () => {
  it('annule et rétablit une modification du document', () => {
    const doc = createMapDoc({ name: 'Originale' })
    store.openMap(doc)
    store.beginChange()
    store.doc.name = 'Modifiée'
    store.endChange('rename', { silent: true })

    expect(store.canUndo()).toBe(true)
    store.undo()
    expect(store.doc.name).toBe('Originale')
    expect(store.canRedo()).toBe(true)

    store.redo()
    expect(store.doc.name).toBe('Modifiée')
    expect(store.canUndo()).toBe(true)
    expect(store.canRedo()).toBe(false)
  })

  it('fusionne les changements proches partageant une clé', () => {
    const doc = createMapDoc()
    store.openMap(doc)
    store.beginChange('draw')
    store.doc.name = 'A'
    store.endChange('draw', { silent: true })
    store.beginChange('draw')
    store.doc.name = 'B'
    store.endChange('draw', { silent: true })
    expect(store.undoStack).toHaveLength(1)
    store.undo()
    expect(store.doc.name).toBe('A')
    store.redo()
    expect(store.doc.name).toBe('B')
  })

  it('l’historique est remis à zéro à l’ouverture d’une carte', () => {
    store.openMap(createMapDoc())
    store.beginChange()
    store.doc.name = 'X'
    store.endChange('edit', { silent: true })
    expect(store.canUndo()).toBe(true)
    store.openMap(createMapDoc())
    expect(store.canUndo()).toBe(false)
  })
})

describe('Sélection et navigation', () => {
  it('sélectionne et retrouve un figuré', () => {
    const doc = createMapDoc()
    const lyr = doc.layers[0]
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2, 48] } })
    LayerService.addFigure(doc, lyr.id, fig)
    store.openMap(doc)
    store.selectFigure(fig.id)
    expect(store.selectedFigureId).toBe(fig.id)
    const sel = store.getSelectedFigure()
    expect(sel.figure.id).toBe(fig.id)
    expect(sel.layer.id).toBe(lyr.id)
    store.clearSelection()
    expect(store.selectedFigureId).toBeNull()
  })

  it('active la couche par défaut à l’ouverture et peut la changer', () => {
    const doc = createMapDoc()
    store.openMap(doc)
    expect(store.activeLayerId).toBe(doc.layers[0].id)
    const lyr = LayerService.addLayer(doc, 'Relief')
    store.setActiveLayer(lyr.id)
    expect(store.activeLayerId).toBe(lyr.id)
  })

  it('change d’outil et revient à l’accueil', () => {
    store.openMap(createMapDoc())
    store.setTool('draw_point')
    expect(store.activeTool).toBe('draw_point')
    store.setScreen('home')
    expect(store.screen).toBe('home')
    expect(store.doc).toBeNull()
  })
})

describe('Anti-perte (brouillon et récupération)', () => {
  it('enregistre un brouillon puis le récupère', async () => {
    const doc = createMapDoc({ name: 'Anti-perte' })
    store.openMap(doc)
    store.doc.name = 'Nom modifié hors sauvegarde'
    await store.saveDoc(true)
    const draft = await getDraft(doc.id)
    expect(draft).toBeDefined()
    expect(draft.id).toBe(doc.id)
  })

  it('restaure un brouillon plus récent que la sauvegarde', async () => {
    const doc = createMapDoc({ name: 'Récup' })
    store.openMap(doc)
    await store.saveDoc(true)
    const newer = { ...store.doc, name: 'Version plus récente', updatedAt: Date.now() + 60000 }
    const { saveDraft } = await import('../src/storage/StorageService.js')
    await saveDraft(newer)
    const restored = await store.restoreDraft()
    expect(restored).toBe(true)
    expect(store.doc.name).toBe('Version plus récente')
  })

  it('ne restaure pas un brouillon obsolète', async () => {
    const doc = createMapDoc({ name: 'Frais' })
    store.openMap(doc)
    await store.saveDoc(true)
    const older = { ...store.doc, name: 'Vieux', updatedAt: store.doc.updatedAt - 60000 }
    const { saveDraft } = await import('../src/storage/StorageService.js')
    await saveDraft(older)
    expect(await store.restoreDraft()).toBe(false)
  })
})
