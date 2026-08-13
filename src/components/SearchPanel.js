import { el, append, clear } from '../ui/dom.js'
import { SearchService } from '../services/SearchService.js'
import { store } from '../state/store.js'

export function openSearch(actions) {
  const overlay = el('div', { class: 'search-overlay' })
  const box = el('div', { class: 'search-box' })
  const input = el('input', { class: 'search-input', placeholder: 'Rechercher un lieu (Paris, Alpes, Europe\u2026)', autocomplete: 'off' })
  const results = el('div', { class: 'search-results' })
  append(box, [input, results])
  append(overlay, box)
  document.body.appendChild(overlay)

  const typeIcon = {
    capital: '\u{1F3DB}\uFE0F',
    city: '\u{1F4CD}',
    port: '\u2693',
    monument: '\u{1F3DB}\uFE0F',
    mountain: '\u26F0\uFE0F',
  }

  function run() {
    clear(results)
    const q = input.value.trim()
    if (!q) return
    const found = SearchService.search(q, 8)
    if (!found.length) {
      append(results, el('div', { class: 'search-empty' }, ['Aucun lieu trouvé hors ligne']))
      return
    }
    for (const p of found) {
      const row = el('button', {
        class: 'search-result',
        type: 'button',
        onClick: () => {
          actions.centerOn(p.lon, p.lat, p.type === 'mountain' ? undefined : undefined)
          overlay.remove()
          document.removeEventListener('keydown', onKey)
        },
      })
      append(row, [
        el('span', { class: 'search-icon' }, [typeIcon[p.type] || '\u{1F4CD}']),
        el('span', { class: 'search-name' }, [p.name]),
        p.country ? el('span', { class: 'search-country' }, [p.country]) : null,
      ])
      results.appendChild(row)
    }
  }

  const onKey = (e) => {
    if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', onKey) }
  }
  input.addEventListener('input', run)
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run() })
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) { overlay.remove(); document.removeEventListener('keydown', onKey) }
  })
  document.addEventListener('keydown', onKey)

  setTimeout(() => { input.focus(); run() }, 40)
  void store
}
