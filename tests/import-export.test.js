import { describe, it, expect } from 'vitest'
import { createMapDoc } from '../src/models/mapModel.js'
import { createFigure } from '../src/models/figureModel.js'
import { LayerService } from '../src/layers/LayerService.js'
import { LegendService } from '../src/legend/LegendService.js'
import { mapDocToGeoCarte, toGeoJSON, sanitizeName } from '../src/services/ExportService.js'
import {
  parseGeoCarte,
  parseGeoJSON,
  sanitizeMapDoc,
  importGeoJSONInto,
  importGeoCarteInto,
} from '../src/services/ImportService.js'

function sampleDoc() {
  const doc = createMapDoc({ name: 'Ma carte' })
  const lyr = doc.layers[0]
  const pt = createFigure('point', { geometry: { type: 'Point', coordinates: [2.35, 48.85] }, meta: { title: 'Paris' } })
  const line = createFigure('line', { geometry: { type: 'LineString', coordinates: [[2.35, 48.85], [5.37, 43.3]] } })
  LayerService.addFigure(doc, lyr.id, pt)
  LayerService.addFigure(doc, lyr.id, line)
  LayerService.setFigureLegend(doc, lyr.id, pt.id, true, 'Capitale')
  LegendService.syncAutoEntries(doc)
  return doc
}

describe('Export / import GeoCarte (round-trip)', () => {
  it('sérialise puis recharge une carte en conservant figurés et légende', () => {
    const doc = sampleDoc()
    const exported = mapDocToGeoCarte(doc)
    const imported = parseGeoCarte(JSON.stringify(exported))
    expect(imported.name).toBe('Ma carte')
    expect(imported.layers).toHaveLength(1)
    expect(imported.layers[0].figures).toHaveLength(2)
    const point = imported.layers[0].figures.find((f) => f.meta.title === 'Paris')
    expect(point.geometry.coordinates[0]).toBeCloseTo(2.35, 6)
    expect(imported.legend).toHaveLength(1)
    expect(imported.legend[0].name).toBe('Capitale')
    expect(imported.legend[0].autoFigureId).toBe(point.id)
    expect(imported.projection).toBe('EPSG:4326')
  })

  it('exporte en GeoJSON avec métadonnées et couche', () => {
    const doc = sampleDoc()
    const gj = toGeoJSON(doc)
    expect(gj.type).toBe('FeatureCollection')
    expect(gj.features).toHaveLength(2)
    const feat = gj.features[0]
    expect(feat.properties.layer).toBe('Figurés')
    expect(feat.properties.kind).toBe('point')
    expect(feat.properties.legend).toBe('Capitale')
    expect(gj.crs.properties.name).toContain('EPSG::4326')
  })

  it('exporte seulement la couche demandée', () => {
    const doc = sampleDoc()
    const other = LayerService.addLayer(doc, 'Autre')
    LayerService.addFigure(doc, other.id, createFigure('text', { text: 'Étiquette' }))
    const gj = toGeoJSON(doc, other.id)
    expect(gj.features).toHaveLength(1)
    expect(gj.features[0].properties.layer).toBe('Autre')
  })

  it('nettote le nom de fichier', () => {
    expect(sanitizeName('Carte: Europe?')).toBe('Carte- Europe-')
    expect(sanitizeName('  ')).toBe('carte')
  })
})

describe('Import GeoJSON', () => {
  it('convertit une FeatureCollection en figurés', () => {
    const gj = {
      type: 'FeatureCollection',
      name: 'Villes',
      features: [
        { type: 'Feature', properties: { name: 'Ville A' }, geometry: { type: 'Point', coordinates: [2, 48] } },
        { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] } },
        { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[0, 0], [0, 1], [1, 1], [0, 0]]] } },
      ],
    }
    const { figures, name } = parseGeoJSON(JSON.stringify(gj))
    expect(name).toBe('Villes')
    expect(figures).toHaveLength(3)
    expect(figures[0].meta.title).toBe('Ville A')
    expect(figures[1].kind).toBe('line')
    expect(figures[2].kind).toBe('polygon')
  })

  it('détecte les cercles via radiusMeters et les flèches via arrow', () => {
    const gj = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { radiusMeters: 25000 }, geometry: { type: 'Point', coordinates: [0, 0] } },
        { type: 'Feature', properties: { arrow: true }, geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] } },
      ],
    }
    const { figures } = parseGeoJSON(JSON.stringify(gj))
    expect(figures[0].kind).toBe('circle')
    expect(figures[0].radiusMeters).toBe(25000)
    expect(figures[1].kind).toBe('arrow')
  })

  it('importe un GeoJSON dans une carte existante', () => {
    const doc = createMapDoc()
    const gj = { type: 'Feature', properties: { name: 'Point' }, geometry: { type: 'Point', coordinates: [3, 47] } }
    const { layer, count } = importGeoJSONInto(doc, JSON.stringify(gj))
    expect(count).toBe(1)
    expect(layer.name).toBe('Import GeoJSON')
    expect(doc.layers).toHaveLength(2)
    expect(layer.figures).toHaveLength(1)
  })
})

describe('Sanitisation et import dans une carte existante', () => {
  it('rejette un document invalide', () => {
    expect(() => sanitizeMapDoc(null)).toThrow()
    expect(() => sanitizeMapDoc(42)).toThrow()
  })

  it('complète les valeurs manquantes d’un document importé', () => {
    const clean = sanitizeMapDoc({})
    expect(clean.format).toBe('geocarte')
    expect(clean.name).toBe('Carte importée')
    expect(clean.layers).toHaveLength(1)
    expect(clean.layers[0].name).toBe('Figurés')
    expect(clean.view.center).toEqual([2.35, 46.8])
    expect(clean.basemap.id).toBe('political')
    expect(clean.legend).toEqual([])
  })

  it('rejette un mauvais JSON ou un format inconnu', () => {
    expect(() => parseGeoCarte('pas du json')).toThrow()
    expect(() => parseGeoCarte(JSON.stringify({ format: 'autre' }))).toThrow()
  })

  it('importe les couches d’une carte dans une carte existante en remappant la légende', () => {
    const target = createMapDoc({ name: 'Cible' })
    const imported = sanitizeMapDoc({
      name: 'Source',
      layers: [
        { name: 'Relief', figures: [{ kind: 'polygon', geometry: { type: 'Polygon', coordinates: [[[0, 0], [0, 1], [1, 0], [0, 0]]] } }] },
      ],
      legend: [{ name: 'Relief', symbol: { shape: 'square', color: '#f00' }, autoFigureId: null }],
    })
    const { layerCount } = importGeoCarteInto(target, imported)
    expect(layerCount).toBe(1)
    expect(target.layers).toHaveLength(2)
    expect(target.layers[1].name).toBe('Relief')
    expect(target.layers[1].figures).toHaveLength(1)
  })
})
