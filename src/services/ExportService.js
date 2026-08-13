import { clone } from '../utils/id.js'

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function downloadJson(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
  downloadBlob(blob, filename)
}

export function sanitizeName(name) {
  const cleaned = String(name || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .slice(0, 60)
  return cleaned || 'carte'
}

export function mapDocToGeoCarte(doc) {
  return clone(doc)
}

export function exportGeoCarte(doc) {
  const data = mapDocToGeoCarte(doc)
  downloadJson(data, `${sanitizeName(doc.name)}.geocarte`)
}

function figureToFeature(fig) {
  const props = {
    kind: fig.kind,
    title: fig.meta && fig.meta.title ? fig.meta.title : undefined,
    description: fig.meta && fig.meta.description ? fig.meta.description : undefined,
    legend: fig.addToLegend ? fig.legendName : undefined,
    radiusMeters: fig.radiusMeters,
    style: fig.style,
  }
  return { type: 'Feature', id: fig.id, geometry: fig.geometry, properties: props }
}

export function toGeoJSON(doc, layerId) {
  const features = []
  const layers = layerId ? doc.layers.filter((l) => l.id === layerId) : doc.layers
  for (const layer of layers) {
    for (const fig of layer.figures || []) {
      const feat = figureToFeature(fig)
      feat.properties.layer = layer.name
      features.push(feat)
    }
  }
  return {
    type: 'FeatureCollection',
    name: doc.name,
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:EPSG::4326' } },
    features,
  }
}

export function exportGeoJSON(doc, layerId) {
  const gj = toGeoJSON(doc, layerId)
  downloadJson(gj, `${sanitizeName(doc.name)}.geojson`)
}
