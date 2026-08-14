import { HomeView } from './components/HomeView.js'
import { EditorView } from './components/EditorView.js'
import { PresentationView } from './components/PresentationView.js'
import { initClassFlow } from './components/ClassFlow.js'
import { store } from './state/store.js'
import { createMap, getMap } from './storage/StorageService.js'
import { createMapDoc } from './models/mapModel.js'
import { createFromTemplate, TEMPLATES } from './services/TemplateService.js'
import { createMapFromGeoCarte } from './services/ImportService.js'
import { BASEMAPS } from './map/basemaps.js'
import { openDialog, confirmDialog, toast } from './ui/dialog.js'
import { el, append, clear } from './ui/dom.js'
import { sync } from './class/SyncService.js'

const appRoot = document.getElementById('app')
const overlayRoot = document.getElementById('overlay-root')

let homeView = null
let editorView = null
let presentationView = null
let initialized = false

const classFlow = initClassFlow({ overlayRoot })

presentationView = PresentationView(overlayRoot, {
  get engine() { return window.__gcEngine || null },
  onExit() {},
})

export async function init() {
  if (initialized) return
  initialized = true
  sync.init()
  renderHome()
  classFlow.onArrival()
}

async function ensureMapStored(doc) {
  const existing = await getMap(doc.id)
  if (!existing) await createMap(doc)
}

function renderHome() {
  clear(appRoot)
  homeView = HomeView(appRoot, {
    onNewMap: openBasemapPicker,
    onOpenMap: (map) => renderEditor(map),
    onTemplates: openTemplates,
    onImportFile: importMapFile,
    onProfile: () => classFlow.openRoleGate(),
  })
}

function renderEditor(doc) {
  clear(appRoot)
  store.openMap(doc)
  editorView = EditorView(appRoot, {
    onBack: () => {
      if (editorView) { editorView.destroy(); editorView = null }
      renderHome()
    },
  })
  // anti-perte : proposer la restauration du brouillon
  setTimeout(async () => {
    const draft = await store.requestRecovery()
    if (!draft) return
    const ok = await confirmDialog({
      title: 'Brouillon non sauvegardé',
      message: `Une version plus récente de « ${draft.name} » a été retrouvée. Restaurer les dernières modifications ?`,
      confirmLabel: 'Restaurer',
      cancelLabel: 'Ignorer',
      danger: false,
    })
    if (ok) await store.restoreDraft()
    else await store.discardDraft()
  }, 1200)
}

function openBasemapPicker() {
  const grid = el('div', { class: 'basemap-grid picker-grid' })
  for (const b of BASEMAPS) {
    if (b.id === 'custom') continue
    const card = el('button', {
      class: 'basemap-card',
      type: 'button',
      onClick: async () => {
        api.close('pick')
        const doc = createMapDoc({ name: 'Nouvelle carte', basemap: { id: b.id } })
        await ensureMapStored(doc)
        renderEditor(doc)
      },
    }, [
      el('span', { class: 'basemap-icon' }, [b.icon]),
      el('span', { class: 'basemap-label' }, [b.label]),
      el('span', { class: 'basemap-desc' }, [b.desc]),
    ])
    append(grid, card)
  }
  const api = openDialog({ title: 'Choisir le fond de la carte', content: grid, wide: true })
  void api
}

function openTemplates() {
  const grid = el('div', { class: 'template-grid' })
  for (const tpl of TEMPLATES) {
    const card = el('button', { class: 'template-card', type: 'button', onClick: async () => {
      api.close('pick')
      const doc = createFromTemplate(tpl)
      await ensureMapStored(doc)
      renderEditor(doc)
    } }, [
      el('span', { class: 'template-icon' }, [tpl.icon]),
      el('span', { class: 'template-label' }, [tpl.label]),
    ])
    append(grid, card)
  }
  const api = openDialog({ title: 'Choisir un modèle', content: grid, wide: false })
  void api
}

function importMapFile() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.geocarte,.json,.geojson'
  input.onchange = async () => {
    const file = input.files && input.files[0]
    if (!file) return
    const text = await file.text()
    try {
      let doc
      if (/\.geojson$/i.test(file.name) || /"type"\s*:\s*"FeatureCollection"/.test(text)) {
        const { importGeoJSONInto } = await import('./services/ImportService.js')
        doc = createMapDoc({ name: file.name.replace(/\.geojson$/i, '') })
        const res = importGeoJSONInto(doc, text, { newLayerName: 'Import GeoJSON' })
        toast(`${res.count} figure(s) importée(s)`)
      } else {
        doc = createMapFromGeoCarte(text, file.name.replace(/\.geocarte$/i, ''))
      }
      await ensureMapStored(doc)
      renderEditor(doc)
    } catch (err) {
      toast('Import impossible : ' + err.message, { kind: 'warn' })
    }
  }
  input.click()
}

export function getPresentation() {
  return presentationView
}
