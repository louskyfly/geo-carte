import { describe, it, expect } from 'vitest'
import {
  geometryToOl,
  geometryFromOl,
  figToOlGeometry,
  geometryCenter,
  geometryToLonLat,
  measureLength,
  measureArea,
  formatGeoCoord,
  lonLatOfGeoPoint,
} from '../src/utils/geojson.js'
import { createFigure } from '../src/models/figureModel.js'

describe('Persistance géographique (EPSG:4326 ↔ EPSG:3857)', () => {
  it('conserve la position d’un point après aller-retour de projection', () => {
    const geo = { type: 'Point', coordinates: [2.35, 48.85] }
    const olGeom = geometryToOl(geo)
    const back = geometryFromOl(olGeom)
    expect(back.type).toBe('Point')
    expect(back.coordinates[0]).toBeCloseTo(2.35, 6)
    expect(back.coordinates[1]).toBeCloseTo(48.85, 6)
  })

  it('conserve les sommets d’une ligne et d’une surface', () => {
    const line = { type: 'LineString', coordinates: [[2.35, 48.85], [5.37, 43.3]] }
    const backLine = geometryFromOl(geometryToOl(line))
    expect(backLine.coordinates[0][0]).toBeCloseTo(2.35, 6)
    expect(backLine.coordinates[1][0]).toBeCloseTo(5.37, 6)

    const poly = { type: 'Polygon', coordinates: [[[2, 48], [3, 48], [3, 49], [2, 49], [2, 48]]] }
    const backPoly = geometryFromOl(geometryToOl(poly))
    expect(backPoly.coordinates[0][0]).toEqual([expect.closeTo(2, 6), expect.closeTo(48, 6)])
  })

  it('convertit une figure en géométrie OpenLayers (point et cercle)', () => {
    const point = createFigure('point', { geometry: { type: 'Point', coordinates: [2.35, 48.85] } })
    const olPoint = figToOlGeometry(point)
    expect(olPoint.getType()).toBe('Point')

    const circle = createFigure('circle', { geometry: { type: 'Point', coordinates: [2.35, 48.85] } })
    circle.radiusMeters = 40000
    const olCircle = figToOlGeometry(circle)
    expect(olCircle.getType()).toBe('Circle')
    expect(olCircle.getRadius()).toBe(40000)
  })

  it('calcule le centre d’une géométrie en coordonnées du monde', () => {
    const line = geometryToOl({ type: 'LineString', coordinates: [[0, 0], [0, 2]] })
    const center = geometryCenter(line)
    expect(center[1]).toBeGreaterThan(0)
    const lonlat = geometryToLonLat(line)
    expect(lonlat.type).toBe('LineString')
  })

  it('retrouve un point d’insertion moyen depuis divers types GeoJSON', () => {
    expect(lonLatOfGeoPoint({ type: 'Point', coordinates: [2, 48] })).toEqual([2, 48])
    const line = lonLatOfGeoPoint({ type: 'LineString', coordinates: [[0, 0], [2, 2]] })
    expect(line[0]).toBeCloseTo(1, 6)
    const poly = lonLatOfGeoPoint({ type: 'Polygon', coordinates: [[[0, 0], [0, 2], [2, 2], [0, 0]]] })
    expect(poly[0]).toBeCloseTo(0.5, 1)
    expect(lonLatOfGeoPoint({ type: 'Point', coordinates: null })).toBeNull()
  })
})

describe('Mesures', () => {
  it('mesure la longueur d’une ligne (≈ 1° de latitude ≈ 111 km)', () => {
    const line = geometryToOl({ type: 'LineString', coordinates: [[0, 0], [0, 1]] })
    const len = measureLength(line)
    expect(len).toBeGreaterThan(110000)
    expect(len).toBeLessThan(112000)
  })

  it('mesure l’aire d’un polygone de 1°x1° à l’équateur (≈ 12300 km²)', () => {
    const poly = geometryToOl({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] })
    const area = measureArea(poly)
    expect(area).toBeGreaterThan(12000e6)
    expect(area).toBeLessThan(12500e6)
  })
})

describe('Formatage de coordonnées', () => {
  it('formate une coordonnée avec orientation E/O N/S', () => {
    expect(formatGeoCoord([2.35, 48.85])).toContain('48.850° N')
    expect(formatGeoCoord([2.35, 48.85])).toContain('2.350° E')
    expect(formatGeoCoord([-3.7, -33.9])).toContain('S')
    expect(formatGeoCoord([-3.7, -33.9])).toContain('O')
  })
})
