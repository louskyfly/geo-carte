import GeoJSON from 'ol/format/GeoJSON'
import Point from 'ol/geom/Point'
import LineString from 'ol/geom/LineString'
import Polygon from 'ol/geom/Polygon'
import Circle from 'ol/geom/Circle'
import { getLength, getArea } from 'ol/sphere'

const DATA_PROJ = 'EPSG:4326'
const MAP_PROJ = 'EPSG:3857'

const reader = new GeoJSON({ dataProjection: DATA_PROJ, featureProjection: MAP_PROJ })
const writer = new GeoJSON({ dataProjection: DATA_PROJ, featureProjection: MAP_PROJ })

export function geometryToOl(geo) {
  if (!geo) return null
  return reader.readGeometry(geo)
}

export function geometryFromOl(olGeom) {
  return writer.writeGeometryObject(olGeom)
}

export function pointFromLonLat(lonlat) {
  return new Point(lonlat).transform(DATA_PROJ, MAP_PROJ)
}

export function lonLatToOlPoint(lonlat) {
  return new Point(lonlat).transform(DATA_PROJ, MAP_PROJ)
}

export function makeOlCircle(lonlat, radiusMeters) {
  const center = pointFromLonLat(lonlat).getCoordinates()
  return new Circle(center, radiusMeters)
}

export function figToOlGeometry(fig) {
  const geo = fig.geometry
  if (!geo) return null
  if (fig.kind === 'circle') {
    const lonlat = geo.coordinates
    return makeOlCircle(lonlat, fig.radiusMeters || 50000)
  }
  return geometryToOl(geo)
}

export function geometryCenter(olGeom) {
  return olGeom.getType() === 'Circle'
    ? olGeom.getCenter()
    : olGeom.getExtent() && [
        (olGeom.getExtent()[0] + olGeom.getExtent()[2]) / 2,
        (olGeom.getExtent()[1] + olGeom.getExtent()[3]) / 2,
      ]
}

export function geometryToLonLat(olGeom) {
  return geometryFromOl(olGeom)
}

export function measureLength(olGeom) {
  return getLength(olGeom)
}

export function measureArea(olGeom) {
  return getArea(olGeom)
}

export function formatGeoCoord(lonlat) {
  const lon = Math.abs(lonlat[0])
  const lat = Math.abs(lonlat[1])
  const lonDir = lonlat[0] >= 0 ? 'E' : 'O'
  const latDir = lonlat[1] >= 0 ? 'N' : 'S'
  const fmt = (v) => v.toFixed(3)
  return `${fmt(lat)}° ${latDir} — ${fmt(lon)}° ${lonDir}`
}

export function lonLatOfGeoPoint(geo) {
  if (!geo) return null
  if (geo.type === 'Point') return geo.coordinates
  if (geo.type === 'LineString') {
    const c = geo.coordinates
    return [c.reduce((a, p) => a + p[0], 0) / c.length, c.reduce((a, p) => a + p[1], 0) / c.length]
  }
  if (geo.type === 'Polygon') {
    const ring = geo.coordinates[0]
    let sx = 0, sy = 0
    for (const p of ring) { sx += p[0]; sy += p[1] }
    return [sx / ring.length, sy / ring.length]
  }
  if (geo.type === 'MultiPolygon') {
    let sx = 0, sy = 0, n = 0
    for (const poly of geo.coordinates) for (const ring of poly) for (const p of ring) { sx += p[0]; sy += p[1]; n++ }
    return n ? [sx / n, sy / n] : null
  }
  return null
}
