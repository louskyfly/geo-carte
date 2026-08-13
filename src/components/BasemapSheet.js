import { el, append, clear } from '../ui/dom.js'
import { store } from '../state/store.js'
import { bus } from '../state/events.js'
import { BASEMAPS, basemapService } from '../map/basemaps.js'
import { toast, promptDialog } from '../ui/dialog.js'
import { putAsset } from '../storage/StorageService.js'

export function BasemapSheet(host, actions) {
  const root = el('div', { class: 'basemap-sheet' })
  host.appendChild(root)

  function render() {
    clear(root)
    const doc = store.doc
    if (!doc) return

    const head = el('div', { class: 'sheet-head' }, [
      el('span', { class: 'sheet-title' }, ['Fond de carte']),
      el('button', { class: 'sheet-close', type: 'button', 'aria-label': 'Fermer', onClick: close }, ['\u2715']),
    ])
    const body = el('div', { class: 'sheet-body' })
    const current = doc.basemap ? doc.basemap.id : 'political'

    const grid = el('div', { class: 'basemap-grid' })
    for (const b of BASEMAPS) {
      const card = el('button', {
        class: `basemap-card ${current === b.id ? 'active' : ''}`,
        type: 'button',
        onClick: () => selectBasemap(b.id),
      })
      append(card, [
        el('span', { class: 'basemap-icon' }, [b.icon]),
        el('span', { class: 'basemap-label' }, [b.label]),
        el('span', { class: 'basemap-desc' }, [b.desc]),
      ])
      grid.appendChild(card)
    }
    append(body, grid)

    const opts = el('div', { class: 'basemap-opts' })
    append(opts, toggle('Noms des pays', doc.base.showLabels !== false, (v) => setBase('showLabels', v)))
    append(opts, toggle('Frontières', doc.base.showBorders !== false, (v) => setBase('showBorders', v)))
    append(opts, toggle('Carte vierge (aucune étiquette ni frontière)', doc.base.showLabels === false && doc.base.showBorders === false, (v) => {
      setBase('showLabels', !v)
      setBase('showBorders', !v)
    }))
    append(opts, toggle('Graticule (méridiens / parallèles)', !!doc.base.graticule, (v) => setBase('graticule', v)))
    append(body, opts)

    if (basemapService.isTileTheme(current)) {
      append(body, el('div', { class: 'basemap-hint' }, ['\u26A0\uFE0F Fond en ligne \u2014 nécessite une connexion internet.']))
    }

    if (current === 'custom') {
      append(body, el('div', { class: 'basemap-custom' }, [
        el('button', { class: 'btn btn-primary', type: 'button', onClick: () => actions.importCustomImage() }, ['Importer une image de fond']),
        doc.basemap.assetId ? el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => actions.removeCustomImage() }, ['Retirer l\'image']) : null,
      ]))
    }

    append(root, [head, body])
  }

  function toggle(label, checked, onChange) {
    const input = el('input', { type: 'checkbox', class: 'toggle-input', checked, onChange: (e) => onChange(e.target.checked) })
    return el('label', { class: 'style-field toggle-row' }, [
      el('span', { class: 'style-label' }, [label]),
      el('span', { class: 'toggle-track' }, [input, el('span', { class: 'toggle-thumb' })]),
    ])
  }

  function setBase(key, value) {
    store.beginChange('base-' + key)
    store.doc.base[key] = value
    store.endChange('basemap')
  }

  async function selectBasemap(id) {
    if (id === 'custom') {
      actions.importCustomImage()
      return
    }
    store.beginChange('basemap-' + id)
    store.doc.basemap = { id }
    store.endChange('basemap')
    close()
  }

  function open() {
    render()
    root.classList.add('open')
  }
  function close() {
    root.classList.remove('open')
  }

  const off = bus.on('doc:changed', () => render())

  return {
    el: root,
    open,
    close,
    destroy() { off(); root.remove() },
  }
}

export async function importCustomImage() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async () => {
    const file = input.files && input.files[0]
    if (!file) return
    try {
      const assetId = await putAsset(file)
      store.beginChange('basemap-custom')
      store.doc.basemap = {
        id: 'custom',
        assetId,
        extent: { left: -180, bottom: -85, right: 180, top: 85 },
      }
      store.endChange('basemap')
      toast('Image de fond ajoutée')
    } catch (err) {
      toast('Impossible d\'enregistrer l\'image', { kind: 'warn' })
    }
  }
  input.click()
}
