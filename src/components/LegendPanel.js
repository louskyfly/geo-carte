import { el, append, clear } from '../ui/dom.js'
import { bus } from '../state/events.js'
import { store } from '../state/store.js'
import { LegendService } from '../legend/LegendService.js'
import { promptDialog, confirmDialog, toast } from '../ui/dialog.js'
import { showMenu } from '../ui/menu.js'

export function renderLegendSymbol(symbol) {
  const s = symbol || { shape: 'square', color: '#4a90d9' }
  const box = el('span', { class: 'legend-symbol' })
  if (s.shape === 'line') {
    append(box, el('span', { class: 'ls-line', style: { background: s.color } }, s.arrowEnd ? ['\u2192'] : []))
  } else if (s.shape === 'glyph') {
    append(box, el('span', { class: 'ls-glyph', style: { color: s.color } }, [s.glyph || '\u2022']))
  } else if (s.shape === 'text') {
    append(box, el('span', { class: 'ls-text', style: { color: s.color } }, [s.glyph || 'Aa']))
  } else if (s.pattern === 'hatch') {
    append(box, el('span', { class: 'ls-hatch', style: { '--ls-color': s.color || '#111' } }))
  } else if (s.pattern === 'dots') {
    append(box, el('span', { class: 'ls-dots', style: { '--ls-color': s.color || '#111' } }))
  } else {
    append(box, el('span', {
      class: 'ls-square',
      style: {
        background: s.color || '#999',
        borderColor: s.strokeColor || 'rgba(0,0,0,0.35)',
        opacity: s.opacity == null ? 1 : s.opacity,
      },
    }))
  }
  return box
}

export function LegendPanel(host, actions) {
  const root = el('div', { class: 'legend-panel' })
  const header = el('div', { class: 'panel-head' }, [
    el('span', { class: 'panel-title' }, ['Légende']),
    el('button', { class: 'add-layer-btn', type: 'button', 'aria-label': 'Ajouter une entrée', onClick: () => addManual() }, ['+']),
  ])
  const list = el('div', { class: 'legend-list' })
  append(root, [header, list])
  host.appendChild(root)

  function addManual() {
    store.beginChange('leg-add')
    const entry = LegendService.addManualEntry(store.doc, { name: 'Nouvelle entrée' })
    store.endChange('legend')
    renameEntry(entry.id)
  }

  async function renameEntry(id) {
    const entry = store.doc.legend.find((e) => e.id === id)
    if (!entry) return
    const name = await promptDialog({ title: 'Renommer la figure', label: 'Nom', value: entry.name || '' })
    if (!name) return
    store.beginChange('leg-rename-' + id)
    LegendService.renameEntry(store.doc, id, name)
    store.endChange('legend')
  }

  async function editDescription(id) {
    const entry = store.doc.legend.find((e) => e.id === id)
    if (!entry) return
    const desc = await promptDialog({ title: 'Description de l\'entrée', label: 'Description (facultatif)', value: entry.description || '' })
    if (desc == null) return
    store.beginChange('leg-desc-' + id)
    LegendService.updateEntry(store.doc, id, { description: desc || '' })
    store.endChange('legend')
  }

  async function editSymbol(id) {
    const entry = store.doc.legend.find((e) => e.id === id)
    if (!entry) return
    const color = await promptDialog({ title: 'Couleur de l\'entrée', label: 'Couleur hex (ex. #ff0000)', value: entry.symbol.color })
    if (!color) return
    store.beginChange('leg-sym-' + id)
    LegendService.updateEntry(store.doc, id, { symbol: { ...entry.symbol, color } })
    store.endChange('legend')
  }

  function render() {
    clear(list)
    const doc = store.doc
    if (!doc) return
    const legend = doc.legend || []
    if (!legend.length) {
      append(list, el('div', { class: 'empty-hint' }, ['La légende est vide. Ajoute une entrée ou coche « ajouter à la légende » sur une figure.']))
      return
    }
    legend.forEach((entry, index) => {
      const row = el('div', { class: 'legend-row' })
      const handle = el('span', { class: 'legend-drag', 'aria-hidden': 'true' }, ['\u2630'])
      const nameBlock = el('div', { class: 'legend-name-block', onDblClick: () => renameEntry(entry.id) }, [
        el('span', { class: 'legend-name' }, [entry.name || 'Sans nom']),
        entry.description ? el('span', { class: 'legend-desc' }, [entry.description]) : null,
      ])
      const up = el('button', { class: 'legend-move', type: 'button', 'aria-label': 'Monter', onClick: () => {
        store.beginChange('leg-move-' + entry.id)
        LegendService.moveEntry(store.doc, entry.id, 'up')
        store.endChange('legend')
      } }, ['\u2191'])
      const down = el('button', { class: 'legend-move', type: 'button', 'aria-label': 'Descendre', onClick: () => {
        store.beginChange('leg-move-' + entry.id)
        LegendService.moveEntry(store.doc, entry.id, 'down')
        store.endChange('legend')
      } }, ['\u2193'])
      const more = el('button', { class: 'legend-more', type: 'button', 'aria-label': 'Options', onClick: (e) => {
        showMenu(e.currentTarget, [
          { label: 'Renommer', icon: '\u270E', onClick: () => renameEntry(entry.id) },
          { label: 'Description', icon: '\u{1F4DD}', onClick: () => editDescription(entry.id) },
          { label: 'Couleur du symbole', icon: '\u{1F3A8}', onClick: () => editSymbol(entry.id) },
          { label: 'Créer une entrée manuelle', icon: '+', onClick: () => addManual() },
          { separator: true },
          { label: 'Supprimer', icon: '\u{1F5D1}', danger: true, onClick: async () => {
            const ok = await confirmDialog({ title: 'Supprimer l\'entrée', message: `Supprimer « ${entry.name} » de la légende ?`, confirmLabel: 'Supprimer' })
            if (!ok) return
            store.beginChange('leg-del-' + entry.id)
            LegendService.removeEntry(store.doc, entry.id)
            store.endChange('legend')
          } },
        ], { align: 'end' })
      } }, ['\u22EF'])
      append(row, [renderLegendSymbol(entry.symbol), nameBlock, el('span', { class: 'spacer' }), up, down, more])
      void index
      list.appendChild(row)
    })
  }

  const off1 = bus.on('doc:changed', () => render())
  const off2 = bus.on('doc:opened', () => render())

  render()

  return {
    el: root,
    destroy() {
      off1(); off2()
      root.remove()
    },
  }
}
