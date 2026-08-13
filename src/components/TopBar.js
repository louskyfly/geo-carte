import { el, button, append } from '../ui/dom.js'
import { store } from '../state/store.js'
import { bus } from '../state/events.js'
import { formatRelative } from '../utils/format.js'

export function TopBar(host, actions) {
  const bar = el('header', { class: 'topbar' })

  const backBtn = button('\u2039 Retour', { variant: 'ghost', class: 'back-btn', onClick: () => actions.onBack() })

  const title = el('div', { class: 'title-block' }, [
    el('span', { class: 'title-text' }, [store.doc ? store.doc.name : '']),
  ])
  title.addEventListener('click', () => actions.onRename())

  const savedLabel = el('span', { class: 'saved-label' })

  const undoBtn = button('\u21B6', { variant: 'ghost', class: 'topbar-icon', 'aria-label': 'Annuler', onClick: () => store.undo() })
  const redoBtn = button('\u21B7', { variant: 'ghost', class: 'topbar-icon', 'aria-label': 'Refaire', onClick: () => store.redo() })

  const searchBtn = button('\u{1F50D}', { variant: 'ghost', class: 'topbar-icon', 'aria-label': 'Rechercher un lieu', onClick: () => actions.onSearch() })

  const importBtn = button('\u2B07 Importer', { variant: 'ghost', class: 'topbar-act', onClick: () => actions.onImport() })
  const exportBtn = button('\u2B06 Exporter', { variant: 'ghost', class: 'topbar-act', onClick: () => actions.onExport() })

  const layersBtn = button('\u2630', { variant: 'ghost', class: 'topbar-icon layers-toggle', 'aria-label': 'Calques et légende', onClick: () => actions.onTogglePanels() })

  const presentBtn = button('\u{1F4FA}', { variant: 'primary', class: 'present-btn', 'aria-label': 'Présentation', onClick: () => actions.onPresent() })

  append(bar, [
    backBtn,
    title,
    savedLabel,
    el('div', { class: 'spacer' }),
    searchBtn,
    undoBtn,
    redoBtn,
    importBtn,
    exportBtn,
    layersBtn,
    presentBtn,
  ])

  const refreshSaved = (state) => {
    if (state.dirty) savedLabel.textContent = 'Sauvegarde\u2026'
    else savedLabel.textContent = formatRelative(state.savedAt)
    undoBtn.disabled = !state.canUndo()
    redoBtn.disabled = !state.canRedo()
    title.firstChild.textContent = state.doc ? state.doc.name : ''
  }

  const off1 = bus.on('doc:changed', () => refreshSaved(store))
  const off2 = bus.on('doc:saved', () => refreshSaved(store))

  host.appendChild(bar)
  refreshSaved(store)

  return {
    el: bar,
    destroy() {
      off1()
      off2()
      bar.remove()
    },
  }
}
