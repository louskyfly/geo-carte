import { el, append, clear } from '../ui/dom.js'
import { store } from '../state/store.js'
import { bus } from '../state/events.js'
import { LayerService } from '../layers/LayerService.js'

function enterFullscreen() {
  const root = document.documentElement
  const req = root.requestFullscreen || root.webkitRequestFullscreen
  if (req) {
    try { req.call(root) } catch { /* ignore */ }
  }
}

function exitFullscreen() {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    const ex = document.exitFullscreen || document.webkitExitFullscreen
    if (ex) {
      try { ex.call(document) } catch { /* ignore */ }
    }
  }
}

export function PresentationView(host, opts) {
  const root = el('div', { class: 'presentation-view' })
  host.appendChild(root)

  const title = el('h1', { class: 'pres-title' })
  const layersBtn = el('button', { class: 'pres-btn', type: 'button', 'aria-label': 'Calques', onClick: () => toggleLayers() }, ['\u2630'])
  const muetteBtn = el('button', { class: 'pres-btn', type: 'button', 'aria-label': 'Carte muette', onClick: () => toggleMuette() }, ['\u{1F9FF}'])
  const zoomIn = el('button', { class: 'pres-btn', type: 'button', 'aria-label': 'Zoom avant', onClick: () => opts.engine.zoomIn() }, ['+'])
  const zoomOut = el('button', { class: 'pres-btn', type: 'button', 'aria-label': 'Zoom arrière', onClick: () => opts.engine.zoomOut() }, ['\u2212'])
  const world = el('button', { class: 'pres-btn', type: 'button', 'aria-label': 'Monde entier', onClick: () => opts.engine.fitWorld() }, ['\u{1F310}'])
  const exit = el('button', { class: 'pres-btn primary', type: 'button', 'aria-label': 'Quitter la présentation', onClick: () => {
    store.setPresentation(false)
  } }, ['Terminer \u2715'])

  const topbar = el('div', { class: 'pres-topbar' }, [title, el('span', { class: 'spacer' }), layersBtn, muetteBtn, zoomIn, zoomOut, world, exit])
  append(root, [topbar])

  const layersPop = el('div', { class: 'pres-layers' })
  append(root, [layersPop])

  function toggleLayers() {
    renderLayersPop()
    layersPop.classList.toggle('open')
  }

  function renderLayersPop() {
    clear(layersPop)
    const doc = store.doc
    for (const layer of doc.layers) {
      const input = el('input', { type: 'checkbox', checked: layer.visible !== false, onInput: (e) => {
        store.beginChange('pres-layer')
        LayerService.setLayerVisible(doc, layer.id, e.target.checked)
        store.endChange('layer')
      } })
      const row = el('label', { class: 'pres-layer-row' }, [input, el('span', {}, [layer.name])])
      append(layersPop, row)
    }
  }

  function toggleMuette() {
    const doc = store.doc
    const on = !(doc.base.showLabels === false && doc.base.showBorders === false)
    store.beginChange('pres-muette')
    doc.base.showLabels = !on
    doc.base.showBorders = !on
    store.endChange('basemap')
    muetteBtn.classList.toggle('active', on)
  }

  function refresh() {
    title.textContent = store.doc ? store.doc.name : ''
    const d = store.doc
    muetteBtn.classList.toggle('active', !!(d && d.base && d.base.showLabels === false && d.base.showBorders === false))
  }

  const off1 = bus.on('doc:changed', () => refresh())
  const off2 = bus.on('doc:opened', () => refresh())

  function show() {
    root.classList.add('open')
    refresh()
    setTimeout(() => {
      if (opts.engine) opts.engine.ol.updateSize()
    }, 80)
    document.body.style.overflow = 'hidden'
    enterFullscreen()
  }

  function hide() {
    root.classList.remove('open')
    layersPop.classList.remove('open')
    document.body.style.overflow = ''
    exitFullscreen()
  }

  const offPres = bus.on('presentation:changed', ({ on }) => {
    if (on) show()
    else hide()
  })

  refresh()

  return {
    el: root,
    show,
    hide,
    destroy() {
      off1(); off2(); offPres()
      document.body.style.overflow = ''
      root.remove()
    },
  }
}
