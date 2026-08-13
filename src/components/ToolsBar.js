import { el, append, clear } from '../ui/dom.js'
import { store } from '../state/store.js'
import { bus } from '../state/events.js'

const TOOLS = [
  { id: 'navigate', icon: '\u270B', label: 'Déplacer' },
  { id: 'point', icon: '\u{1F4CD}', label: 'Point' },
  { id: 'circle', icon: '\u2B55', label: 'Cercle' },
  { id: 'rectangle', icon: '\u25A1', label: 'Rectangle' },
  { id: 'polygon', icon: '\u{1F53A}', label: 'Polygone' },
  { id: 'line', icon: '\u3030\uFE0F', label: 'Ligne' },
  { id: 'arrow', icon: '\u27A1\uFE0F', label: 'Flèche' },
  { id: 'surface', icon: '\u25A3', label: 'Surface' },
  { id: 'hatch', icon: '\u2571', label: 'Hachures' },
  { id: 'dots', icon: '\u22EF', label: 'Pointillés' },
  { id: 'text', icon: 'T', label: 'Texte' },
  { id: 'measure', icon: '\u{1F4CF}', label: 'Mesure' },
]

export function ToolsBar(host, actions) {
  const root = el('div', { class: 'tools-bar', role: 'toolbar', 'aria-label': 'Outils de dessin' })
  host.appendChild(root)

  function render() {
    clear(root)
    for (const t of TOOLS) {
      const btn = el('button', {
        class: `tool-btn ${store.activeTool === t.id ? 'active' : ''}`,
        type: 'button',
        'aria-label': t.label,
        title: t.label,
        onClick: () => {
          store.setTool(store.activeTool === t.id ? 'navigate' : t.id)
        },
      })
      const icon = el('span', { class: 'tool-icon' }, [t.icon])
      const label = el('span', { class: 'tool-label' }, [t.label])
      append(btn, [icon, label])
      root.appendChild(btn)
    }
  }

  const off1 = bus.on('tool:changed', () => render())

  render()

  return {
    el: root,
    destroy() { off1(); root.remove() },
  }
}
