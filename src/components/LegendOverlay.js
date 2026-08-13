import { el, append, clear } from '../ui/dom.js'
import { store } from '../state/store.js'
import { bus } from '../state/events.js'
import { renderLegendSymbol } from './LegendPanel.js'
import { showMenu } from '../ui/menu.js'

export function LegendOverlay(host) {
  const root = el('div', { class: 'legend-overlay' })
  const title = el('div', { class: 'legend-ov-title' }, ['Légende'])
  const handle = el('span', { class: 'legend-ov-handle', 'aria-label': 'Déplacer la légende' }, ['\u2630'])
  const body = el('div', { class: 'legend-ov-body' })
  append(root, [title, handle, body])
  host.appendChild(root)

  function render() {
    clear(body)
    const doc = store.doc
    if (!doc) return
    const legend = doc.legend || []
    if (!legend.length) {
      append(body, el('div', { class: 'legend-ov-empty' }, ['Aucune entrée']))
      return
    }
    for (const entry of legend) {
      const row = el('div', { class: 'legend-ov-row' })
      append(row, [renderLegendSymbol(entry.symbol), el('span', { class: 'legend-ov-name' }, [entry.name])])
      body.appendChild(row)
    }
    applyPosition()
  }

  function applyPosition() {
    const pos = (store.doc && store.doc.legendPosition) || { mode: 'tl' }
    root.classList.remove('tl', 'tr', 'bl', 'br', 'free')
    if (pos.mode === 'free') {
      root.classList.add('free')
      root.style.left = `${pos.x || 12}px`
      root.style.top = `${pos.y || 12}px`
    } else {
      root.classList.add(pos.mode || 'tl')
      root.style.left = ''
      root.style.top = ''
    }
  }

  function openPositionMenu(e) {
    const doc = store.doc
    const pos = doc.legendPosition || { mode: 'tl' }
    showMenu(e.currentTarget, [
      { label: 'Haut gauche', active: pos.mode === 'tl', onClick: () => setPos({ mode: 'tl' }) },
      { label: 'Haut droit', active: pos.mode === 'tr', onClick: () => setPos({ mode: 'tr' }) },
      { label: 'Bas gauche', active: pos.mode === 'bl', onClick: () => setPos({ mode: 'bl' }) },
      { label: 'Bas droit', active: pos.mode === 'br', onClick: () => setPos({ mode: 'br' }) },
      { label: 'Position libre', active: pos.mode === 'free', onClick: () => setPos({ mode: 'free', x: pos.x || 12, y: pos.y || 12 }) },
    ], { align: 'end' })
  }

  function setPos(patch) {
    store.beginChange('leg-pos')
    const pos = { ...((store.doc.legendPosition) || { mode: 'tl' }), ...patch }
    store.doc.legendPosition = pos
    store.endChange('legend')
    applyPosition()
  }

  function startDrag(e) {
    e.preventDefault()
    if (e.button === 2) return
    const rect = root.parentElement.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const startLeft = parseFloat(root.style.left) || 12
    const startTop = parseFloat(root.style.top) || 12
    const move = (ev) => {
      let x = startLeft + (ev.clientX - startX)
      let y = startTop + (ev.clientY - startY)
      x = Math.max(4, Math.min(rect.width - root.offsetWidth - 4, x))
      y = Math.max(4, Math.min(rect.height - root.offsetHeight - 4, y))
      root.style.left = `${x}px`
      root.style.top = `${y}px`
      root.classList.add('free')
      root.classList.remove('tl', 'tr', 'bl', 'br')
      store.doc.legendPosition = { mode: 'free', x, y }
    }
    const up = () => {
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', up)
    }
    document.addEventListener('pointermove', move)
    document.addEventListener('pointerup', up)
  }

  title.addEventListener('pointerdown', startDrag)
  handle.addEventListener('click', openPositionMenu)

  const off1 = bus.on('doc:changed', () => render())
  const off2 = bus.on('doc:opened', () => render())

  render()

  return {
    el: root,
    destroy() { off1(); off2(); root.remove() },
  }
}
