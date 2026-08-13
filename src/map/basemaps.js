import GeoJSON from 'ol/format/GeoJSON'
import VectorSource from 'ol/source/Vector'
import ImageStatic from 'ol/source/ImageStatic'
import XYZ from 'ol/source/XYZ'
import Style from 'ol/style/Style'
import Fill from 'ol/style/Fill'
import Stroke from 'ol/style/Stroke'
import Text from 'ol/style/Text'
import RegularShape from 'ol/style/RegularShape'
import { fromLonLat, toLonLat } from 'ol/proj'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { getAsset } from '../storage/StorageService.js'
import { PLACES } from '../data/places.js'

const OSM_ATTR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'

const TILES = {
  osm: {
    url: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
    maxZoom: 19,
    attribution: OSM_ATTR,
  },
  satellite: {
    url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
    maxZoom: 19,
    attribution: '© Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  },
  topo: {
    url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`,
    maxZoom: 19,
    attribution: '© Esri, USGS, NOAA',
  },
  shaded: {
    url: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/${z}/${y}/${x}`,
    maxZoom: 13,
    attribution: '© Esri',
  },
  relief: {
    url: (z, x, y) => `https://a.tile.opentopomap.org/${z}/${x}/${y}.png`,
    maxZoom: 17,
    attribution: `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a> (CC-BY-SA)`,
  },
  light: {
    url: (z, x, y) => `https://basemaps.cartocdn.com/light_all/${z}/${x}/${y}.png`,
    maxZoom: 19,
    attribution: `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>`,
  },
  voyager: {
    url: (z, x, y) => `https://basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}.png`,
    maxZoom: 19,
    attribution: `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>`,
  },
}

export const BASEMAPS = [
  { id: 'political', label: 'Politique', icon: '\u{1F3F3}\uFE0F', desc: 'Pays colorés, frontières et noms' },
  { id: 'physical', label: 'Physique', icon: '\u{1F33F}', desc: 'Relief du terrain, rivières et lacs' },
  { id: 'relief', label: 'Relief topographique', icon: '\u{1F5FB}', desc: 'Relief avec couleurs selon l\'altitude', tile: true },
  { id: 'osm', label: 'OpenStreetMap', icon: '\u{1F5FA}\uFE0F', desc: 'Carte routière interactive', tiles: TILES.osm },
  { id: 'satellite', label: 'Satellite', icon: '\u{1F6F0}\uFE0F', desc: 'Imagerie satellite du monde', tiles: TILES.satellite },
  { id: 'topo', label: 'Topographique', icon: '\u{1F3D4}\uFE0F', desc: 'Carte topographique détaillée', tiles: TILES.topo },
  { id: 'shaded', label: 'Relief ombré', icon: '\u{1F304}', desc: 'Relief du monde en 3D ombrée', tiles: TILES.shaded },
  { id: 'light', label: 'Carte claire', icon: '\u{1F324}\uFE0F', desc: 'Fond épuré, idéal pour les croquis', tiles: TILES.light },
  { id: 'voyager', label: 'Voyager', icon: '\u{1F9ED}', desc: 'Carte colorée avec détails', tiles: TILES.voyager },
  { id: 'muette', label: 'Carte vierge', icon: '\u{1F9FF}', desc: 'Fond neutre, idéal pour les élèves' },
  { id: 'custom', label: 'Personnalisé', icon: '\u{1F5BC}\uFE0F', desc: 'Image locale géoréférencée' },
]

const MUTED = [
  '#f5c9a8', '#c8e0d0', '#f2d8d0', '#d0d8ee', '#efe0b8', '#d8e8c0',
  '#e8c8d8', '#c8e8e0', '#f0d8b8', '#d8d0e8', '#d0e0d8', '#e8d0b0',
  '#c8d8e8', '#e8d8c0', '#d8e0e0', '#e0d8d0',
]

const MUTED_ALPHA = 'cc'

const LAND_PHYSICAL = 'rgba(222,226,199,0.9)'
const LAND_RELIEF = 'rgba(228,214,186,0.9)'
const LAKE_FILL = 'rgba(148,190,220,0.85)'
const RIVER_STROKE = 'rgba(120,170,210,0.9)'
const BORDER_STROKE = 'rgba(110,110,115,0.55)'
const MUETTE_BORDER = 'rgba(140,140,145,0.45)'

const LABEL_MAX_RES = 38000

function hashStr(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

function labelStyle(text, color = '#333338', size = 11, offsetY = 0) {
  return new Text({
    text,
    font: `${size}px -apple-system, "Helvetica Neue", Arial, sans-serif`,
    fill: new Fill({ color }),
    stroke: new Stroke({ color: 'rgba(255,255,255,0.92)', width: 3 }),
    offsetY,
  })
}

const gjsonReader = new GeoJSON({ featureProjection: 'EPSG:3857' })

class BasemapService {
  constructor() {
    this._cache = new Map()
    this._baseSources = new Map()
    this._tileSources = new Map()
    this._customUrl = null
  }

  async load(name) {
    if (this._cache.has(name)) return this._cache.get(name)
    const url = `data/world-${name}.geojson`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Impossible de charger ${url}`)
    const gj = await res.json()
    this._cache.set(name, gj)
    return gj
  }

  makeSource(features) {
    const src = new VectorSource({ features })
    return src
  }

  async countriesFeatures() {
    const gj = await this.load('countries')
    const feats = gjsonReader.readFeatures(gj)
    for (const f of feats) {
      const p = f.getProperties()
      f.set('_kind', 'country')
      f.set('_h', hashStr(p.ADM0_A3 || p.ADMIN || 'x'))
      f.set('NAME_FR', p.NAME_FR || p.ADMIN || p.NAME)
    }
    return feats
  }

  async waterFeatures() {
    const lakes = await this.load('lakes')
    const rivers = await this.load('rivers')
    const lakeFeats = gjsonReader.readFeatures(lakes)
    for (const f of lakeFeats) f.set('_kind', 'lake')
    const riverFeats = gjsonReader.readFeatures(rivers)
    for (const f of riverFeats) f.set('_kind', 'river')
    return [...lakeFeats, ...riverFeats]
  }

  mountainFeatures() {
    const feats = []
    for (const p of PLACES) {
      if (p.type !== 'mountain') continue
      const pt = new Point([p.lon, p.lat])
      pt.transform('EPSG:4326', 'EPSG:3857')
      feats.push(new Feature({ geometry: pt, _kind: 'mountain', _name: p.name }))
    }
    return feats
  }

  async getBaseSource(theme) {
    if (this._baseSources.has(theme)) return this._baseSources.get(theme)
    const source = await this._buildBaseSource(theme)
    this._baseSources.set(theme, source)
    return source
  }

  isTileTheme(theme) {
    return !!TILES[theme]
  }

  basemapMeta(id) {
    return BASEMAPS.find((b) => b.id === id) || null
  }

  getTileSource(theme) {
    if (this._tileSources.has(theme)) return this._tileSources.get(theme)
    const meta = TILES[theme]
    if (!meta) return null
    const src = new XYZ({
      tileUrlFunction: (coord) => {
        const z = coord[0]
        const x = coord[1]
        const y = coord[2]
        if (z == null || x == null || y == null) return undefined
        const n = 2 ** z
        if (y < 0 || y >= n) return undefined
        const nx = ((x % n) + n) % n
        return meta.url(z, nx, y)
      },
      maxZoom: meta.maxZoom,
      attribution: meta.attribution,
    })
    this._tileSources.set(theme, src)
    return src
  }

  async _buildBaseSource(theme) {
    const src = new VectorSource()
    if (theme === 'none' || theme === 'custom') return src
    try {
      const countries = await this.countriesFeatures()
      src.addFeatures(countries)
    } catch (err) {
      console.error('basemap countries', err)
    }
    if (theme === 'physical' || theme === 'relief') {
      try {
        const water = await this.waterFeatures()
        src.addFeatures(water)
      } catch (err) {
        console.error('basemap water', err)
      }
    }
    if (theme === 'political') {
      try {
        const water = await this.waterFeatures()
        for (const f of water) if (f.get('_kind') === 'lake') src.addFeature(f)
      } catch { /* ignore */ }
    }
    if (theme === 'relief') {
      for (const f of this.mountainFeatures()) src.addFeature(f)
    }
    return src
  }

  baseStyleFn(theme, flags) {
    const showLabels = flags.showLabels !== false
    const showBorders = flags.showBorders !== false
    const muetteMode = !showLabels && !showBorders
    return (feature, resolution) => {
      const kind = feature.get('_kind')
      const styles = []
      if (kind === 'country') {
        if (theme === 'political') {
          if (showBorders) styles.push(new Style({ stroke: new Stroke({ color: BORDER_STROKE, width: 0.9 }) }))
          styles.push(new Style({ fill: new Fill({ color: MUTED[feature.get('_h') % MUTED.length] + MUTED_ALPHA }), zIndex: 1 }))
          if (showLabels && resolution < LABEL_MAX_RES) {
            styles.push(new Style({ text: labelStyle(feature.get('NAME_FR') || ''), zIndex: 3 }))
          }
        } else if (theme === 'physical') {
          if (muetteMode) {
            if (showBorders) styles.push(new Style({ stroke: new Stroke({ color: MUETTE_BORDER, width: 0.7 }) }))
          } else {
            styles.push(new Style({ fill: new Fill({ color: LAND_PHYSICAL }), zIndex: 1 }))
          }
        } else if (theme === 'relief') {
          if (muetteMode) {
            if (showBorders) styles.push(new Style({ stroke: new Stroke({ color: MUETTE_BORDER, width: 0.7 }) }))
          } else {
            styles.push(new Style({ fill: new Fill({ color: LAND_RELIEF }), zIndex: 1 }))
          }
        } else if (theme === 'muette') {
          if (showBorders) styles.push(new Style({ stroke: new Stroke({ color: MUETTE_BORDER, width: 0.7 }), zIndex: 2 }))
        }
      } else if (kind === 'lake') {
        if (theme === 'political') {
          styles.push(new Style({ fill: new Fill({ color: LAKE_FILL }) }))
        } else if (theme === 'physical' || theme === 'relief') {
          if (!muetteMode) styles.push(new Style({ fill: new Fill({ color: LAKE_FILL }) }))
        }
      } else if (kind === 'river') {
        if (theme === 'physical' || theme === 'relief') {
          if (!muetteMode) styles.push(new Style({ stroke: new Stroke({ color: RIVER_STROKE, width: 0.8 }) }))
        }
      } else if (kind === 'mountain') {
        if (theme === 'relief' && !muetteMode) {
          const g = feature.getGeometry()
          styles.push(new Style({
            image: new RegularShape({
              points: 3, radius: 7, fill: new Fill({ color: 'rgba(122,93,61,0.9)' }),
              stroke: new Stroke({ color: 'rgba(70,50,30,0.8)', width: 1 }),
            }),
          }))
          if (showLabels && resolution < LABEL_MAX_RES * 1.6) {
            styles.push(new Style({
              text: labelStyle(feature.get('_name') || '', '#6b4a2a', 10, -12),
            }))
          }
          void g
        }
      }
      return styles
    }
  }

  async applyCustom(engine, doc) {
    const cfg = doc.basemap
    const layer = engine.customImageLayer
    if (!cfg || cfg.id !== 'custom' || !cfg.assetId) {
      layer.setVisible(false)
      return
    }
    try {
      const asset = await getAsset(cfg.assetId)
      if (!asset || !asset.blob) {
        layer.setVisible(false)
        return
      }
      const url = URL.createObjectURL(asset.blob)
      if (this._customUrl) URL.revokeObjectURL(this._customUrl)
      this._customUrl = url
      const extent = cfg.extent || { left: -180, bottom: -85, right: 180, top: 85 }
      const tl = fromLonLat([extent.left, extent.top])
      const br = fromLonLat([extent.right, extent.bottom])
      const src = new ImageStatic({
        url,
        imageExtent: [tl[0], br[1], br[0], tl[1]],
        projection: 'EPSG:3857',
      })
      layer.setSource(src)
      layer.setVisible(true)
    } catch (err) {
      console.error('custom basemap', err)
      layer.setVisible(false)
    }
  }
}

export const basemapService = new BasemapService()

export function extentToLonLat(extent) {
  const bl = toLonLat([extent[0], extent[1]])
  const tr = toLonLat([extent[2], extent[3]])
  return { left: bl[0], bottom: bl[1], right: tr[0], top: tr[1] }
}
