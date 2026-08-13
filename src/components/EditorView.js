import { el, append, clear } from '../ui/dom.js'
import { store } from '../state/store.js'
import { bus } from '../state/events.js'
import { MapEngine } from '../map/MapEngine.js'
import { EditorTools } from '../tools/EditorTools.js'
import { TopBar } from './TopBar.js'
import { LayersPanel } from './LayersPanel.js'
import { LegendPanel } from './LegendPanel.js'
import { ToolsBar } from './ToolsBar.js'
import { FigureEditor, StyleSheet } from './FigureEditor.js'
import { BasemapSheet, importCustomImage } from './BasemapSheet.js'
import { LegendOverlay } from './LegendOverlay.js'
import { openSearch } from './SearchPanel.js'
import { LayerService } from '../layers/LayerService.js'
import { LegendService } from '../legend/LegendService.js'
import { createFigure } from '../models/figureModel.js'
import { promptDialog, confirmDialog, toast } from '../ui/dialog.js'
import { showMenu } from '../ui/menu.js'
import { exportGeoCarte, exportGeoJSON } from '../services/ExportService.js'
import { parseGeoJSON, importGeoJSONInto, importGeoCarteInto } from '../services/ImportService.js'
import { deleteAsset } from '../storage/StorageService.js'
import { throttle } from '../utils/debounce.js'

export function EditorView(appRoot, { onBack }) {
  const view = el('div', { class: 'editor-view' })

  const topbarHost = el('div', { class: 'topbar-host' })
  const main = el('div', { class: 'editor-main' })
  const sidePanel = el('aside', { class: 'side-panel' })
  const tabBar = el('div', { class: 'side-tabs' })
  const tabLayers = el('button', { class: 'side-tab active', type: 'button', onClick: () => selectTab('layers') }, ['Calques'])
  const tabLegend = el('button', { class: 'side-tab', type: 'button', onClick: () => selectTab('legend') }, ['Légende'])
  append(tabBar, [tabLayers, tabLegend])

  const layersHost = el('div', { class: 'side-pane active' })
  const legendHost = el('div', { class: 'side-pane' })
  append(sidePanel, [tabBar, layersHost, legendHost])

  const mapWrap = el('div', { class: 'map-wrap' })
  const mapCanvas = el('div', { class: 'map-canvas' })
  const legendOvHost = el('div', { class: 'legend-ov-host' })
  const toolsHost = el('div', { class: 'tools-host' })
  const figEditorHost = el('div', { class: 'fig-editor-host' })
  const zoomHost = el('div', { class: 'zoom-controls' })
  const basemapBtnHost = el('div', { class: 'basemap-fab' })

  append(mapWrap, [mapCanvas, legendOvHost, toolsHost, figEditorHost, zoomHost, basemapBtnHost])
  append(main, [sidePanel, mapWrap])
  append(view, [topbarHost, main])

  const sheetHost = el('div', { class: 'sheet-host' })
  append(view, sheetHost)
  appRoot.appendChild(view)

  // ----- engine + tools -----
  const engine = new MapEngine(mapCanvas)
  window.__gcEngine = engine
  let tools = null

  // ----- zoom controls -----
  const zoomIn = el('button', { class: 'z-btn', type: 'button', 'aria-label': 'Zoom avant', onClick: () => engine.zoomIn() }, ['+'])
  const zoomOut = el('button', { class: 'z-btn', type: 'button', 'aria-label': 'Zoom arrière', onClick: () => engine.zoomOut() }, ['\u2212'])
  const zoomWorld = el('button', { class: 'z-btn', type: 'button', 'aria-label': 'Monde entier', onClick: () => engine.fitWorld() }, ['\u{1F310}'])
  const basemapBtn = el('button', { class: 'z-btn basemap-fab-btn', type: 'button', 'aria-label': 'Fond de carte', onClick: () => basemapSheet.open() }, ['\u{1F5FA}\uFE0F'])
  append(zoomHost, [zoomIn, zoomOut, zoomWorld])
  append(basemapBtnHost, [basemapBtn])

  // ----- panels -----
  const layersPanel = LayersPanel(layersHost, { scrollToLayer: (id) => {
    const elRow = layersHost.querySelector(`[data-layer]`)
    void elRow; void id
  } })

  const legendPanel = LegendPanel(legendHost, {})
  const legendOverlay = LegendOverlay(legendOvHost)
  ToolsBar(toolsHost, {})

  const topBar = TopBar(topbarHost, {
    onBack: () => {
      if (store.dirty) store.saveDoc(true)
      store.setScreen('home')
      onBack && onBack()
    },
    onRename: renameMap,
    onSearch: () => openSearch(controller),
    onImport: importFiles,
    onExport: exportMenu,
    onTogglePanels: () => toggleSidePanel(),
    onPresent: () => {
      store.saveDoc(true)
      store.setPresentation(true)
    },
  })

  const figureEditor = FigureEditor(figEditorHost, {
    fitToFigure: (id) => engine.fitSelection(id),
    openStyleSheet: (fig) => styleSheet.open(fig),
    commit: () => store.saveDoc(true),
  })

  const styleSheet = StyleSheet(sheetHost, {
    fitToFigure: (id) => engine.fitSelection(id),
  })

  const basemapSheet = BasemapSheet(sheetHost, {
    importCustomImage: async () => {
      await importCustomImage()
      basemapSheet.open()
    },
    removeCustomImage: async () => {
      const assetId = store.doc.basemap && store.doc.basemap.assetId
      store.beginChange('basemap-remove')
      store.doc.basemap = { id: 'political' }
      store.endChange('basemap')
      if (assetId) await deleteAsset(assetId)
      toast('Image de fond retirée')
    },
  })

  // ----- tools controller -----
  const controller = {
    selectedFigureId: () => store.selectedFigureId,
    onSelect(figId) {
      if (figId) {
        const found = LayerService.findFigure(store.doc, figId)
        if (found) store.selectFigure(figId)
      } else {
        store.clearSelection()
      }
    },
    onSelectAt(ids, px) {
      const items = []
      for (const id of ids) {
        const found = LayerService.findFigure(store.doc, id)
        if (!found) continue
        const { figure, layer } = found
        items.push({
          label: `${figure.meta.title || figure.legendName || figLabel(figure)} (${layer.name})`,
          onClick: () => store.selectFigure(id),
        })
      }
      if (!items.length) return
      const anchor = el('div', { style: { position: 'absolute', left: px[0], top: px[1], width: 1, height: 1 } })
      document.body.appendChild(anchor)
      showMenu(anchor, items, { align: 'start' })
      setTimeout(() => anchor.remove(), 50)
    },
    onDrawEnd(payload) {
      const doc = store.doc
      const layer = LayerService.getActiveLayer(doc, store.activeLayerId)
      if (!layer) {
        store.beginChange('layer-create')
        const l = LayerService.addLayer(doc, 'Figurés')
        store.activeLayerId = l.id
        store.endChange('layer')
      }
      if (layer && layer.locked) {
        toast('Calque verrouillé — déverrouille-le pour dessiner', { kind: 'warn' })
        store.setTool('navigate')
        return
      }
      if (payload.kind === 'text') {
        finishTextDraw(payload)
        return
      }
      store.beginChange('draw-' + payload.kind)
      const fig = createFigure(payload.kind, {
        geometry: payload.geometry,
        radiusMeters: payload.radiusMeters,
        text: payload.text,
      })
      if (payload.kind === 'hatch') fig.style.hatch.type = 'diagonal'
      if (payload.kind === 'dots') fig.style.dot = { radius: 2, spacing: 12, color: '#111111', opacity: 0.9 }
      LayerService.addFigure(doc, store.activeLayerId, fig)
      if (layer.autoLegend && payload.kind !== 'measure') {
        fig.addToLegend = true
        fig.legendName = figLabel(fig)
      }
      LegendService.syncAutoEntries(doc)
      store.endChange('draw')
      store.selectFigure(fig.id)
      if (payload.kind === 'measure') store.setTool('navigate')
    },
    onGeometryEnd(figId, { geometry, radiusMeters }) {
      const found = LayerService.findFigure(store.doc, figId)
      if (!found) return
      if (found.layer.locked) return
      store.beginChange('geom-' + figId, 'geom-' + figId)
      LayerService.updateFigureGeometry(store.doc, found.layer.id, figId, geometry, radiusMeters)
      store.endChange('geometry', { silent: true })
      if (found.figure.kind === 'measure') engine.ol.render()
    },
    centerOn(lon, lat) {
      engine.centerOn([lon, lat], 6)
    },
  }

  async function finishTextDraw(payload) {
    const text = await promptDialog({ title: 'Ajouter un texte', label: 'Texte', value: '' })
    if (text == null || text === '') {
      store.setTool('navigate')
      return
    }
    store.beginChange('draw-text')
    const fig = createFigure('text', { geometry: payload.geometry, text })
    LayerService.addFigure(store.doc, store.activeLayerId, fig)
    const layer = LayerService.getActiveLayer(store.doc, store.activeLayerId)
    if (layer && layer.autoLegend) {
      fig.addToLegend = true
      fig.legendName = text
    }
    LegendService.syncAutoEntries(store.doc)
    store.endChange('draw')
    store.selectFigure(fig.id)
  }

  function figLabel(fig) {
    const kinds = {
      point: 'Point', circle: 'Cercle', line: 'Ligne', arrow: 'Flèche',
      polygon: 'Surface', rectangle: 'Rectangle', hatch: 'Hachures',
      dots: 'Pointillés', text: 'Texte', measure: 'Mesure',
    }
    return kinds[fig.kind] || 'Figure'
  }

  tools = new EditorTools(engine, controller)

  // ----- selection chooser on map: highlight on pointer -----
  engine.ol.on('singleclick', (e) => {
    void e
  })

  // ----- side panel tab switching -----
  function selectTab(tab) {
    tabLayers.classList.toggle('active', tab === 'layers')
    tabLegend.classList.toggle('active', tab === 'legend')
    layersHost.classList.toggle('active', tab === 'layers')
    legendHost.classList.toggle('active', tab === 'legend')
  }

  function toggleSidePanel() {
    view.classList.toggle('panels-collapsed')
  }

  // ----- map rename -----
  async function renameMap() {
    const name = await promptDialog({ title: 'Nom de la carte', label: 'Nom', value: store.doc.name })
    if (!name) return
    store.beginChange('map-rename')
    store.doc.name = name
    store.endChange('map')
    store.saveDoc(true)
  }

  // ----- import -----
  function importFiles() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.geocarte,.json,.geojson'
    input.onchange = async () => {
      const file = input.files && input.files[0]
      if (!file) return
      const text = await file.text()
      try {
        if (/\.geojson$/i.test(file.name) || /"type"\s*:\s*"FeatureCollection"/.test(text)) {
          store.beginChange('import-geojson')
          const res = importGeoJSONInto(store.doc, text, { layerId: store.activeLayerId, newLayerName: 'Import GeoJSON' })
          LegendService.syncAutoEntries(store.doc)
          store.endChange('import')
          store.saveDoc(true)
          toast(`${res.count} figure(s) importée(s)`)
        } else {
          store.beginChange('import-geocarte')
          const imported = JSON.parse(text)
          const res = importGeoCarteInto(store.doc, imported)
          LegendService.syncAutoEntries(store.doc)
          store.endChange('import')
          store.saveDoc(true)
          toast(`${res.layerCount} calque(s) importé(s)`)
        }
      } catch (err) {
        toast('Import impossible : ' + err.message, { kind: 'warn' })
      }
    }
    input.click()
  }

  // ----- export menu -----
  function exportMenu(e) {
    showMenu(e.currentTarget, [
      { label: 'Exporter la carte (.geocarte)', icon: '\u{1F5BC}\uFE0F', onClick: () => { exportGeoCarte(store.doc); toast('Export .geocarte') } },
      { label: 'Exporter en GeoJSON', icon: '\u{1F4E6}', onClick: () => { exportGeoJSON(store.doc); toast('Export GeoJSON') } },
      { separator: true },
      { label: 'Image PNG', icon: '\u{1F4F7}', onClick: async () => {
        toast('Génération de l\'image\u2026')
        const blob = await engine.exportImageBlob(1400, 'image/png', 1)
        if (!blob) { toast('Échec de l\'export image', { kind: 'warn' }); return }
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${(store.doc.name || 'carte').replace(/[\\/:*?"<>|]+/g, '-')}.png`
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 4000)
      } },
    ], { align: 'end' })
  }

  // ----- events -----
  const offOpened = bus.on('doc:opened', () => openDoc())
  const offChanged = bus.on('doc:changed', ({ reason }) => {
    if (reason === 'style-live') return
    renderDocThrottled()
    LegendService.syncAutoEntries(store.doc)
  })
  const offSaved = bus.on('doc:saved', () => {})
  const offTool = bus.on('tool:changed', ({ tool }) => {
    tools.setTool(tool)
  })
  const offSelection = bus.on('selection:changed', ({ figureId }) => {
    tools.refreshSelection()
    if (!figureId && styleSheet) styleSheet.close()
  })
  const offPresent = bus.on('presentation:changed', ({ on }) => {
    view.classList.toggle('presentation', on)
    if (on) {
      engine.ol.updateSize()
    }
  })
  const offMuette = bus.on('muette:changed', () => {})

  const renderDocThrottled = throttle(() => {
    engine.renderDoc(store.doc).then(() => {
      tools.refreshSelection()
      scheduleThumb()
    })
  }, 80)

  const scheduleThumb = throttle(() => {
    setTimeout(async () => {
      const url = await engine.capture(340)
      if (url) store.setThumbnail(url)
    }, 600)
  }, 2000)

  async function openDoc() {
    await engine.renderDoc(store.doc)
    tools.setTool('navigate')
    engine.setSelectedFigId(null)
    const layer = LayerService.getActiveLayer(store.doc, store.activeLayerId)
    if (!layer && store.doc.layers.length) store.activeLayerId = store.doc.layers[0].id
    scheduleThumb()
    setTimeout(() => engine.ol.updateSize(), 100)
  }

  // keyboard shortcuts
  const onKey = (e) => {
    const tag = e.target && e.target.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return
    const mod = e.metaKey || e.ctrlKey
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (e.shiftKey) store.redo()
      else store.undo()
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault()
      store.redo()
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      const sel = store.getSelectedFigure()
      if (sel) {
        e.preventDefault()
        deleteSelected()
      }
    } else if (e.key === 'Escape') {
      store.clearSelection()
      store.setTool('navigate')
    }
  }
  document.addEventListener('keydown', onKey)

  async function deleteSelected() {
    const sel = store.getSelectedFigure()
    if (!sel) return
    const { figure, layer } = sel
    store.beginChange('fig-del-' + figure.id)
    LayerService.removeFigure(store.doc, layer.id, figure.id)
    LegendService.syncAutoEntries(store.doc)
    store.endChange('figure')
    store.clearSelection()
    store.saveDoc(true)
  }

  // window resize
  const onResize = () => engine.ol.updateSize()
  window.addEventListener('resize', onResize)

  // ----- cleanup -----
  function destroy() {
    offOpened(); offChanged(); offSaved(); offTool(); offSelection(); offPresent(); offMuette()
    document.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', onResize)
    tools.destroy()
    engine.destroy()
    topBar.destroy()
    layersPanel.destroy()
    legendPanel.destroy()
    legendOverlay.destroy()
    figureEditor.destroy()
    styleSheet.destroy()
    basemapSheet.destroy()
    view.remove()
  }

  // init
  openDoc()

  return { view, destroy }
}
