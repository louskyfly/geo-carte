import { describe, it, expect, afterAll } from 'vitest'
import {
  createMap,
  saveMap,
  getMaps,
  getMap,
  deleteMap,
  duplicateMap,
  saveDraft,
  getDraft,
  deleteDraft,
  putAsset,
  getAsset,
  deleteAsset,
} from '../src/storage/StorageService.js'
import { createMapDoc } from '../src/models/mapModel.js'
import { createFigure } from '../src/models/figureModel.js'
import { LayerService } from '../src/layers/LayerService.js'

const created = []

async function freshDoc(name) {
  const doc = createMapDoc({ name })
  created.push(doc.id)
  return doc
}

afterAll(async () => {
  for (const id of created) {
    await deleteMap(id).catch(() => {})
  }
})

describe('Sauvegarde des cartes (IndexedDB)', () => {
  it('crée, lit et liste les cartes du plus récent au plus ancien', async () => {
    const a = await freshDoc('Carte A')
    await createMap(a)
    await new Promise((r) => setTimeout(r, 10))
    const b = await freshDoc('Carte B')
    await createMap(b)

    const list = await getMaps()
    expect(list.find((m) => m.id === a.id).name).toBe('Carte A')
    expect(list.find((m) => m.id === b.id).name).toBe('Carte B')
    expect(list[0].id).toBe(b.id)
  })

  it('met à jour une carte existante sans changer son identifiant', async () => {
    const doc = await freshDoc('Mise à jour')
    await createMap(doc)
    doc.name = 'Renommée'
    await saveMap(doc)
    const reloaded = await getMap(doc.id)
    expect(reloaded.name).toBe('Renommée')
    expect(reloaded.id).toBe(doc.id)
  })

  it('supprime une carte et son brouillon', async () => {
    const doc = await freshDoc('Supprimée')
    await createMap(doc)
    await saveDraft(doc)
    await deleteMap(doc.id)
    expect(await getMap(doc.id)).toBeUndefined()
    expect(await getDraft(doc.id)).toBeUndefined()
  })

  it('duplique une carte avec un nouvel identifiant', async () => {
    const doc = await freshDoc('Dupliquée')
    await createMap(doc)
    const copy = await duplicateMap(doc)
    created.push(copy.id)
    expect(copy.id).not.toBe(doc.id)
    expect(copy.name).toBe('Dupliquée (copie)')
    expect((await getMap(copy.id)).name).toBe('Dupliquée (copie)')
  })

  it('persiste les figurés dans la carte enregistrée', async () => {
    const doc = await freshDoc('Avec figurés')
    const fig = createFigure('point', { geometry: { type: 'Point', coordinates: [2.35, 48.85] } })
    LayerService.addFigure(doc, doc.layers[0].id, fig)
    await createMap(doc)
    const reloaded = await getMap(doc.id)
    expect(reloaded.layers[0].figures).toHaveLength(1)
    expect(reloaded.layers[0].figures[0].geometry.coordinates[0]).toBeCloseTo(2.35, 6)
  })
})

describe('Brouillons et actifs', () => {
  it('enregistre et récupère un brouillon', async () => {
    const doc = await freshDoc('Brouillon')
    await saveDraft(doc)
    const draft = await getDraft(doc.id)
    expect(draft.name).toBe('Brouillon')
    await deleteDraft(doc.id)
    expect(await getDraft(doc.id)).toBeUndefined()
  })

  it('stocke et relit un actif binaire (fond personnalisé)', async () => {
    const blob = new Blob(['contenu-image'], { type: 'image/png' })
    const id = await putAsset(blob)
    const asset = await getAsset(id)
    expect(asset.id).toBe(id)
    expect(asset.blob).toBeInstanceOf(Blob)
    await deleteAsset(id)
    expect(await getAsset(id)).toBeUndefined()
  })
})
