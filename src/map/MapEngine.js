import OLMap from 'ol/Map'
import View from 'ol/View'
import { defaults as defaultInteractions } from 'ol/interaction'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import TileLayer from 'ol/layer/Tile'
import ImageLayer from 'ol/layer/Image'
import Graticule from 'ol/layer/Graticule'
import { Attribution as AttributionControl } from 'ol/control'
import Feature from 'ol/Feature'
import { fromLonLat, toLonLat } from 'ol/proj'
import { bus } from '../state/events.js'
import { figToOlGeometry } from '../utils/geojson.js'
import { figureStyleFn, SELECTION_STYLE } from '../figures/figureStyles.js'
import { basemapService } from './basemaps.js'
import { throttle } from '../utils/debounce.js'

export class MapEngine {
  constructor(container) {
    this.container = container
    this.doc = null
    this.userLayers = new Map()
    this.figFeatures = new Map()

    this.baseLayer = new VectorLayer({ zIndex: 0 })
    this.rasterLayer = new TileLayer({ zIndex: 0, visible: false })
    this.customImageLayer = new ImageLayer({ zIndex: 0, visible: false })
    this.selectionLayer = new VectorLayer({ zIndex: 200, style: SELECTION_STYLE })
    this.selectionSource = new VectorSource()
    this.selectionLayer.setSource(this.selectionSource)

    this.graticule = new Graticule({
      strokeStyle: { color: 'rgba(90,90,95,0.25)', width: 1, lineDash: [2, 4] },
      showLabels: false,
      visible: false,
    })

    this.ol = new OLMap({
      target: container,
      layers: [this.baseLayer, this.rasterLayer, this.customImageLayer, this.graticule],
      interactions: defaultInteractions({ pinchRotate: false, altShiftDragRotate: false }),
      controls: [new AttributionControl({ collapsible: true })],
    })

    this.baseLayer.setSource(new VectorSource())

    this.graticule.setVisible(false)

    const onMove = throttle(() => this._syncView(), 250)
    this.ol.on('moveend', onMove)
    this.ol.on('singleclick', () => this._syncView())
  }

  _syncView() {
    if (!this.doc) return
    const view = this.ol.getView()
    const [lon, lat] = toLonLat(view.getCenter())
    this.doc.view = {
      center: [Math.round(lon * 1e4) / 1e4, Math.round(lat * 1e4) / 1e4],
      zoom: Math.round(view.getZoom() * 100) / 100,
      rotation: view.getRotation() || 0,
    }
    bus.emit('map:viewchanged', { view: this.doc.view })
  }

  async renderDoc(doc) {
    this.doc = doc
    const view = this.ol.getView()
    const v = doc.view || { center: [2.35, 46.8], zoom: 5.6, rotation: 0 }
    if (view.getZoom() !== v.zoom) view.setZoom(v.zoom)
    if (view.getRotation() !== (v.rotation || 0)) view.setRotation(v.rotation || 0)
    const center = fromLonLat(v.center)
    if (view.getCenter() && Math.abs(view.getCenter()[0] - center[0]) + Math.abs(view.getCenter()[1] - center[1]) > 0.5) {
      view.setCenter(center)
    } else if (!view.getCenter()) {
      view.setCenter(center)
    }
    await this.renderBase(doc)
    this.renderUserLayers(doc)
    this.updateSelection()
    this.graticule.setVisible(!!doc.base.graticule)
    this.ol.render()
  }

  async renderBase(doc) {
    const theme = doc.basemap ? doc.basemap.id : 'political'
    if (theme === 'custom') {
      this.baseLayer.setVisible(false)
      this.rasterLayer.setVisible(false)
      await basemapService.applyCustom(this, doc)
      return
    }
    this.customImageLayer.setVisible(false)
    if (basemapService.isTileTheme(theme)) {
      this.baseLayer.setVisible(false)
      this.rasterLayer.setSource(basemapService.getTileSource(theme))
      this.rasterLayer.setVisible(true)
      return
    }
    this.rasterLayer.setVisible(false)
    if (theme === 'none') {
      this.baseLayer.setVisible(false)
      return
    }
    const source = await basemapService.getBaseSource(theme)
    this.baseLayer.setSource(source)
    this.baseLayer.setStyle(basemapService.baseStyleFn(theme, doc.base))
    this.baseLayer.setVisible(true)
  }

  renderUserLayers(doc) {
    const layerIds = new Set(doc.layers.map((l) => l.id))
    for (const [id, entry] of [...this.userLayers]) {
      if (!layerIds.has(id)) {
        this.ol.removeLayer(entry.layer)
        this.userLayers.delete(id)
      }
    }
    this.figFeatures.clear()
    doc.layers.forEach((layer, index) => {
      let entry = this.userLayers.get(layer.id)
      if (!entry) {
        const source = new VectorSource()
        const layerObj = new VectorLayer({ source })
        this.userLayers.set(layer.id, { layer: layerObj, source })
        entry = this.userLayers.get(layer.id)
        this.ol.addLayer(layerObj)
      }
      const visible = layer.visible !== false
      entry.layer.setVisible(visible)
      entry.layer.setOpacity(layer.opacity == null ? 1 : layer.opacity)
      entry.layer.setZIndex(index + 1)
      entry.layer.setStyle(null)

      const source = entry.source
      source.clear()
      const features = []
      for (const fig of layer.figures || []) {
        const geom = figToOlGeometry(fig)
        if (!geom) continue
        const feature = new Feature({ geometry: geom })
        feature.set('figId', fig.id)
        feature.set('layerId', layer.id)
        feature.set('kind', fig.kind)
        feature.setStyle(figureStyleFn(fig))
        features.push(feature)
        this.figFeatures.set(fig.id, feature)
      }
      source.addFeatures(features)
    })
  }

  getFeatureByFigId(figId) {
    return this.figFeatures.get(figId) || null
  }

  updateFigureStyle(figId, fig) {
    const feature = this.getFeatureByFigId(figId)
    if (feature && fig) {
      feature.setStyle(figureStyleFn(fig))
      feature.changed()
    }
    this.ol.render()
  }

  updateSelection() {
    this.selectionSource.clear()
    const id = this._selectedFigId
    if (!id) return
    const feature = this.getFeatureByFigId(id)
    if (!feature) return
    const clone = feature.clone()
    clone.setStyle(SELECTION_STYLE)
    this.selectionSource.addFeature(clone)
  }

  setSelectedFigId(id) {
    this._selectedFigId = id || null
    this.updateSelection()
  }

  // ----- view helpers -----
  getViewState() {
    const view = this.ol.getView()
    const [lon, lat] = toLonLat(view.getCenter())
    return { center: [lon, lat], zoom: view.getZoom(), rotation: view.getRotation() }
  }

  zoomIn() {
    this.ol.getView().animate({ zoom: this.ol.getView().getZoom() + 1, duration: 200 })
  }

  zoomOut() {
    this.ol.getView().animate({ zoom: this.ol.getView().getZoom() - 1, duration: 200 })
  }

  fitWorld() {
    this.ol.getView().animate({ center: fromLonLat([0, 20]), zoom: 1.8, rotation: 0, duration: 400 })
  }

  fitLonLatBounds(bounds, padding = 60) {
    const extent = [
      fromLonLat([bounds.left, bounds.bottom])[0],
      fromLonLat([bounds.left, bounds.bottom])[1],
      fromLonLat([bounds.right, bounds.top])[0],
      fromLonLat([bounds.right, bounds.top])[1],
    ]
    this.ol.getView().fit(extent, { padding, duration: 400, maxZoom: 12 })
  }

  fitSelection(figId) {
    const feature = this.getFeatureByFigId(figId)
    if (!feature) return
    const geom = feature.getGeometry()
    if (geom.getType() === 'Point') {
      this.ol.getView().animate({ center: geom.getCoordinates(), zoom: Math.max(this.ol.getView().getZoom(), 7), duration: 400 })
    } else {
      this.ol.getView().fit(geom.getExtent(), { padding: 80, duration: 400, maxZoom: 12 })
    }
  }

  setRotation(rad) {
    this.ol.getView().animate({ rotation: rad, duration: 300 })
  }

  centerOn(lonlat, zoom) {
    this.ol.getView().animate({ center: fromLonLat(lonlat), zoom: zoom == null ? this.ol.getView().getZoom() : zoom, duration: 400 })
  }

  setGraticule(show) {
    this.graticule.setVisible(show)
  }

  getMapPixelCoord() {
    return this.ol.getPixelFromCoordinate.bind(this.ol)
  }

  forEachFeatureAtPixel(pixel, cb, opts) {
    this.ol.forEachFeatureAtPixel(pixel, cb, opts)
  }

  destroy() {
    this.ol.setTarget(null)
  }

  async capture(width = 320, type = 'image/jpeg', quality = 0.72) {
    const size = this.ol.getSize() || [1024, 768]
    const height = Math.max(1, Math.round((width * size[1]) / size[0]))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width)
    canvas.height = height
    const view = this.ol.getView()
    const exportMap = new OLMap({
      target: canvas,
      layers: this.ol.getLayers().getArray().slice(),
      view: new View({
        center: view.getCenter(),
        resolution: view.getResolution(),
        rotation: view.getRotation(),
        projection: view.getProjection(),
      }),
      pixelRatio: 1,
    })
    try {
      exportMap.renderSync()
      await new Promise((r) => setTimeout(r, 1000))
      exportMap.renderSync()
      return canvas.toDataURL(type, quality)
    } catch (err) {
      console.error('capture failed', err)
      return null
    } finally {
      exportMap.setTarget(null)
    }
  }

  async exportImageBlob(width = 1400, type = 'image/png', quality = 1) {
    const dataUrl = await this.capture(width, type, quality)
    if (!dataUrl) return null
    const res = await fetch(dataUrl)
    return res.blob()
  }
}
