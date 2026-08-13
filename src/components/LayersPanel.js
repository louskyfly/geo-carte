import { el, append, clear } from '../ui/dom.js'
import { bus } from '../state/events.js'
import { store } from '../state/store.js'
import { LayerService } from '../layers/LayerService.js'
import { LegendService } from '../legend/LegendService.js'
import { promptDialog, confirmDialog, toast } from '../ui/dialog.js'
import { showMenu } from '../ui/menu.js'
import { accentOf } from '../models/layerModel.js'

export function LayersPanel(host, actions) {
  const root = el('div', { class: 'layers-panel' })

  const header = el('div', { class: 'panel-head' }, [
    el('span', { class: 'panel-title' }, ['Calques']),
    buttonEl('+', 'Nouveau calque', () => addLayer()),
  ])

  const list = el('div', { class: 'layer-list' })

  append(root, [header, list])
  host.appendChild(root)

  function addLayer() {
    store.beginChange('layer-add')
    const layer = LayerService.addLayer(store.doc, `Calque ${store.doc.layers.length + 1}`)
    store.endChange('layer')
    store.setActiveLayer(layer.id)
    actions.scrollToLayer(layer.id)
  }

  function render() {
    clear(list)
    const doc = store.doc
    if (!doc) return
    doc.layers.forEach((layer, index) => {
      const accent = accentOf(layer, index)
      const figCount = (layer.figures || []).length

      const row = el('div', {
        class: `layer-row ${layer.id === store.activeLayerId ? 'active' : ''}`,
        style: { '--accent': accent },
      })

      const colorDot = el('label', { class: 'layer-color-wrap', title: 'Couleur du calque' }, [
        el('span', { class: 'layer-color-dot', style: { background: accent } }),
        el('input', {
          type: 'color',
          value: accent,
          class: 'layer-color-input',
          'aria-label': 'Couleur du calque',
          onInput: (e) => {
            store.beginChange('layer-color-' + layer.id, 'layer-color')
            LayerService.setLayerColor(store.doc, layer.id, e.target.value)
            store.endChange('layer-color')
          },
        }),
      ])

      const visibilityBtn = el('button', {
        class: `layer-vis-btn ${layer.visible === false ? 'off' : ''}`,
        type: 'button',
        'aria-label': layer.visible === false ? 'Afficher le calque' : 'Masquer le calque',
        onClick: () => {
          store.beginChange('layer-vis-' + layer.id)
          LayerService.setLayerVisible(store.doc, layer.id, layer.visible === false)
          store.endChange('layer')
        },
      }, [layer.visible === false ? '\u25CB' : '\u25C9'])

      const lockBtn = el('button', {
        class: `layer-lock-btn ${layer.locked ? 'on' : ''}`,
        type: 'button',
        'aria-label': layer.locked ? 'Déverrouiller' : 'Verrouiller',
        onClick: () => {
          store.beginChange('layer-lock-' + layer.id)
          LayerService.setLayerLocked(store.doc, layer.id, !layer.locked)
          store.endChange('layer')
        },
      }, [layer.locked ? '\u{1F512}' : '\u{1F513}'])

      const name = el('span', { class: 'layer-name' }, [layer.name])
      const count = el('span', { class: 'layer-count' }, [`${figCount}`])

      const moreBtn = el('button', { class: 'layer-more-btn', type: 'button', 'aria-label': 'Actions du calque', onClick: (e) => {
        showMenu(e.currentTarget, layerMenu(layer, index), { align: 'end' })
      } }, ['\u22EF'])

      const body = el('div', { class: 'layer-row-body' }, [
        el('div', { class: 'layer-row-main' }, [visibilityBtn, lockBtn, colorDot, name, el('span', { class: 'spacer' }), count, moreBtn]),
      ])

      const opacityWrap = el('div', { class: 'layer-opacity' }, [
        el('input', {
          type: 'range', min: '0', max: '100', value: Math.round((layer.opacity == null ? 1 : layer.opacity) * 100),
          'aria-label': 'Opacité du calque',
          onInput: (e) => {
            store.beginChange('layer-op-' + layer.id, 'layer-op')
            LayerService.setLayerOpacity(store.doc, layer.id, Number(e.target.value) / 100)
            store.endChange('layer-op', { silent: true })
          },
        }),
      ])

      append(body, opacityWrap)
      append(row, body)
      row.addEventListener('click', (e) => {
        if (e.target.closest('input, button')) return
        store.setActiveLayer(layer.id)
      })

      list.appendChild(row)
    })
  }

  function layerMenu(layer, index) {
    const items = [
      { label: 'Renommer', icon: '\u270E', onClick: async () => {
        const name = await promptDialog({ title: 'Renommer le calque', label: 'Nom', value: layer.name })
        if (!name) return
        store.beginChange('layer-rename-' + layer.id)
        LayerService.renameLayer(store.doc, layer.id, name)
        store.endChange('layer')
      } },
      { label: 'Dupliquer', icon: '\u{1F5C4}', onClick: () => {
        store.beginChange('layer-dup-' + layer.id)
        LayerService.duplicateLayer(store.doc, layer.id)
        store.endChange('layer')
      } },
      index > 0 ? { label: 'Monter', icon: '\u2191', onClick: () => {
        store.beginChange('layer-move-' + layer.id)
        LayerService.moveLayer(store.doc, layer.id, 'up')
        store.endChange('layer')
      } } : null,
      index < store.doc.layers.length - 1 ? { label: 'Descendre', icon: '\u2193', onClick: () => {
        store.beginChange('layer-move-' + layer.id)
        LayerService.moveLayer(store.doc, layer.id, 'down')
        store.endChange('layer')
      } } : null,
      { separator: true },
      { label: layer.autoLegend ? 'Ne pas ajouter automatiquement à la légende' : 'Ajouter automatiquement à la légende', onClick: () => {
        store.beginChange('layer-autoleg-' + layer.id)
        LayerService.setLayerAutoLegend(store.doc, layer.id, !layer.autoLegend)
        store.endChange('layer')
      } },
      { label: 'Tout verrouiller', icon: '\u{1F512}', onClick: () => {
        store.beginChange('layer-lockall')
        for (const l of store.doc.layers) l.locked = true
        store.endChange('layer')
      } },
      { separator: true },
      { label: 'Supprimer', icon: '\u{1F5D1}', danger: true, onClick: async () => {
        const ok = await confirmDialog({ title: 'Supprimer le calque', message: `Supprimer « ${layer.name} » et ses ${(layer.figures || []).length} figures ?` })
        if (!ok) return
        store.beginChange('layer-del-' + layer.id)
        LayerService.removeLayer(store.doc, layer.id)
        LegendService.syncAutoEntries(store.doc)
        if (store.activeLayerId === layer.id) {
          store.activeLayerId = store.doc.layers.length ? store.doc.layers[0].id : null
        }
        store.endChange('layer', {})
        store.saveDoc(true)
        toast('Calque supprimé')
      } },
    ]
    return items
  }

  function buttonEl(label, aria, onClick) {
    return el('button', { class: 'add-layer-btn', type: 'button', 'aria-label': aria, onClick }, [label])
  }

  const off1 = bus.on('doc:changed', () => render())
  const off2 = bus.on('layer:active', () => render())
  const off3 = bus.on('doc:opened', () => render())

  render()

  return {
    el: root,
    destroy() {
      off1(); off2(); off3()
      root.remove()
    },
  }
}
