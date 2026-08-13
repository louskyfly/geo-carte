import Draw from 'ol/interaction/Draw'
import Select from 'ol/interaction/Select'
import Modify from 'ol/interaction/Modify'
import Translate from 'ol/interaction/Translate'
import { click } from 'ol/events/condition'
import Polygon from 'ol/geom/Polygon'
import Style from 'ol/style/Style'
import Stroke from 'ol/style/Stroke'
import Fill from 'ol/style/Fill'
import CircleStyle from 'ol/style/Circle'
import { geometryFromOl, makeOlCircle } from '../utils/geojson.js'
import { toLonLat } from 'ol/proj'

const DRAW_STYLE = new Style({
  fill: new Fill({ color: 'rgba(10,132,255,0.18)' }),
  stroke: new Stroke({ color: '#0a84ff', width: 2 }),
  image: new CircleStyle({ radius: 5, fill: new Fill({ color: '#0a84ff' }) }),
})

const DRAW_TOOLS = ['point', 'circle', 'rectangle', 'polygon', 'line', 'arrow', 'surface', 'hatch', 'dots', 'text', 'measure']

export function isDrawTool(tool) {
  return DRAW_TOOLS.includes(tool)
}

export class EditorTools {
  constructor(engine, controller) {
    this.engine = engine
    this.controller = controller
    this.map = engine.ol
    this.draw = null
    this._selectedFeatures = null

    this.select = new Select({
      condition: click,
      hitTolerance: 12,
      filter: (feature) => feature.get('figId') != null,
      style: null,
    })
    this.modify = new Modify({ features: this.select.getFeatures(), hitTolerance: 12 })
    this.translate = new Translate({ features: this.select.getFeatures() })

    this.select.on('select', (e) => {
      const feats = e.selected
      if (!feats.length) {
        this.controller.onSelect(null)
        return
      }
      this._handleMaybeMultiple(e)
    })
    this.modify.on('modifyend', (e) => {
      for (const feature of e.features.getArray()) {
        this.controller.onGeometryEnd(feature.get('figId'), this._olGeomToDoc(feature))
      }
    })
    this.translate.on('translateend', (e) => {
      const feats = e.features.getArray()
      for (const feature of feats) {
        this.controller.onGeometryEnd(feature.get('figId'), this._olGeomToDoc(feature))
      }
    })
  }

  _handleMaybeMultiple(e) {
    const px = e.mapBrowserEvent.pixel
    const candidates = []
    this.map.forEachFeatureAtPixel(px, (f) => {
      if (f.get('figId') && !f.get('_draw')) candidates.push(f)
      return candidates.length < 5
    }, { hitTolerance: 14 })
    const unique = []
    const seen = new Set()
    for (const f of candidates) {
      const id = f.get('figId')
      if (!seen.has(id)) { seen.add(id); unique.push(f) }
    }
    if (unique.length > 1) {
      this.controller.onSelectAt(unique.map((f) => f.get('figId')), px)
    } else if (unique.length === 1) {
      this.controller.onSelect(unique[0].get('figId'))
    } else {
      this.controller.onSelect(null)
    }
  }

  _olGeomToDoc(feature) {
    const geom = feature.getGeometry()
    if (geom.getType() === 'Circle') {
      const [lon, lat] = toLonLat(geom.getCenter())
      return { geometry: { type: 'Point', coordinates: [lon, lat] }, radiusMeters: geom.getRadius() }
    }
    return { geometry: geometryFromOl(geom) }
  }

  setTool(tool) {
    this._setDoubleClickZoom(!isDrawTool(tool))
    this.map.removeInteraction(this.draw)
    this.draw = null
    if (isDrawTool(tool)) {
      this.map.removeInteraction(this.select)
      this.map.removeInteraction(this.modify)
      this.map.removeInteraction(this.translate)
      this.addDraw(tool)
    } else {
      this._ensureEditInteractions()
      this.refreshSelection()
    }
  }

  _setDoubleClickZoom(active) {
    const dcz = this.map.getInteractions().getArray().find((i) => i.constructor.name === 'DoubleClickZoom')
    if (dcz) dcz.setActive(active)
  }

  _ensureEditInteractions() {
    if (!this.map.getInteractions().getArray().includes(this.select)) this.map.addInteraction(this.select)
    if (!this.map.getInteractions().getArray().includes(this.modify)) this.map.addInteraction(this.modify)
    if (!this.map.getInteractions().getArray().includes(this.translate)) this.map.addInteraction(this.translate)
  }

  refreshSelection() {
    const id = this.controller.selectedFigureId()
    this._selectedFeatures = null
    this.select.getFeatures().clear()
    if (id) {
      const feature = this.engine.getFeatureByFigId(id)
      if (feature) {
        this.select.getFeatures().push(feature)
        this._selectedFeatures = feature
        this.engine.setSelectedFigId(id)
        return
      }
    }
    this.engine.setSelectedFigId(null)
  }

  addDraw(tool) {
    resetRectangleAnchor()
    const typeMap = {
      point: 'Point',
      circle: 'Circle',
      rectangle: 'Circle',
      polygon: 'Polygon',
      line: 'LineString',
      arrow: 'LineString',
      surface: 'Polygon',
      hatch: 'Polygon',
      dots: 'Polygon',
      text: 'Point',
      measure: 'LineString',
    }
    const opts = { type: typeMap[tool], style: DRAW_STYLE }
    if (tool === 'rectangle') {
      opts.geometryFunction = rectangleGeometry
    }
    if (tool === 'surface' || tool === 'polygon') {
      opts.maxPoints = undefined
    }
    const draw = new Draw(opts)
    draw.on('drawstart', () => {})
    draw.on('drawend', (e) => this._onDrawEnd(tool, e.feature))
    this.draw = draw
    this.map.addInteraction(draw)
  }

  _onDrawEnd(tool, feature) {
    const geom = feature.getGeometry()
    let payload
    if (tool === 'circle') {
      const [lon, lat] = toLonLat(geom.getCenter())
      payload = {
        kind: 'circle',
        geometry: { type: 'Point', coordinates: [lon, lat] },
        radiusMeters: geom.getRadius(),
      }
    } else {
      payload = { kind: tool, geometry: geometryFromOl(geom) }
    }
    this.controller.onDrawEnd(payload)
  }

  clearSelection() {
    this.select.getFeatures().clear()
    this.engine.setSelectedFigId(null)
  }

  destroy() {
    this.map.removeInteraction(this.select)
    this.map.removeInteraction(this.modify)
    this.map.removeInteraction(this.translate)
    if (this.draw) this.map.removeInteraction(this.draw)
  }
}

let rectFirst = null

export function resetRectangleAnchor() {
  rectFirst = null
}

function _rectGeom(flatCoordinates, geometry) {
  if (!rectFirst) {
    rectFirst = flatCoordinates.slice(0, 2)
  }
  const [ax, ay] = rectFirst
  const bx = flatCoordinates[0]
  const by = flatCoordinates[1]
  const minX = Math.min(ax, bx)
  const maxX = Math.max(ax, bx)
  const minY = Math.min(ay, by)
  const maxY = Math.max(ay, by)
  if (geometry instanceof Polygon) {
    geometry.setCoordinates([[[minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY], [minX, minY]]])
    return geometry
  }
  return new Polygon([[[minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY], [minX, minY]]])
}

export function rectangleGeometry(flatCoordinates, geometry) {
  return _rectGeom(flatCoordinates, geometry)
}
