import { el, append } from './dom.js'

let currentMenu = null

export function closeMenu() {
  if (currentMenu) {
    currentMenu.remove()
    currentMenu = null
  }
}

export function showMenu(anchorEl, items, opts = {}) {
  closeMenu()
  const { title = null, align = 'start' } = opts
  const menu = el('div', { class: 'popover-menu' })
  if (title) append(menu, el('div', { class: 'popover-title' }, [title]))
  for (const item of items) {
    if (!item) continue
    if (item.separator) {
      append(menu, el('div', { class: 'popover-sep' }))
      continue
    }
    const row = el('button', {
      class: `popover-item ${item.danger ? 'danger' : ''} ${item.active ? 'active' : ''}`,
      type: 'button',
      onClick: () => {
        closeMenu()
        if (item.onClick) item.onClick()
      },
    })
    if (item.icon != null) append(row, el('span', { class: 'popover-icon' }, [item.icon]))
    const label = el('span', { class: 'popover-label' }, [item.label])
    if (item.hint) append(row, [label, el('span', { class: 'popover-hint' }, [item.hint])])
    else append(row, label)
    append(menu, row)
  }
  append(document.body, menu)

  const rect = anchorEl.getBoundingClientRect()
  const mw = menu.offsetWidth || 240
  const mh = menu.offsetHeight || 200
  let left = align === 'end' ? rect.right - mw : rect.left
  left = Math.max(8, Math.min(left, window.innerWidth - mw - 8))
  let top = rect.bottom + 6
  if (top + mh > window.innerHeight - 8) {
    top = rect.top - mh - 6
    if (top < 8) top = rect.bottom + 6
  }
  menu.style.left = `${left}px`
  menu.style.top = `${top}px`
  requestAnimationFrame(() => menu.classList.add('open'))

  currentMenu = menu

  const onDoc = (e) => {
    if (!menu.contains(e.target) && !anchorEl.contains(e.target)) {
      closeMenu()
      document.removeEventListener('pointerdown', onDoc)
    }
  }
  setTimeout(() => document.addEventListener('pointerdown', onDoc), 10)

  return menu
}
