import { el, append, clear } from './dom.js'

const root = () => document.getElementById('overlay-root')

export function openDialog({ title = '', content = null, actions = null, wide = false, onClose = null }) {
  const overlay = el('div', { class: 'dialog-overlay' })
  const card = el('div', { class: `dialog-card ${wide ? 'wide' : ''}`, role: 'dialog', 'aria-modal': 'true' })
  const head = el('div', { class: 'dialog-head' }, [el('div', { class: 'dialog-title' }, [title])])
  const body = el('div', { class: 'dialog-body' })
  const foot = el('div', { class: 'dialog-foot' })

  if (content) append(body, content)
  if (actions) append(foot, actions)

  const close = (result) => {
    overlay.remove()
    if (onClose) onClose(result)
  }

  append(card, [head, body, foot])
  append(overlay, card)
  append(root(), overlay)

  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) close('cancel')
  })
  const onKey = (e) => {
    if (e.key === 'Escape') { close('cancel'); document.removeEventListener('keydown', onKey) }
  }
  document.addEventListener('keydown', onKey)

  const api = { close, overlay, card, body, foot }
  return api
}

export function confirmDialog({ title, message, confirmLabel = 'Supprimer', cancelLabel = 'Annuler', danger = true }) {
  return new Promise((resolve) => {
    let settled = false
    const finish = (v) => {
      if (settled) return
      settled = true
      resolve(v)
    }
    const actions = [
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { api.close('cancel'); finish(false) } }, [cancelLabel]),
      el('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, type: 'button', onClick: () => { finish(true); api.close('ok') } }, [confirmLabel]),
    ]
    const body = el('div', { class: 'dialog-message' }, [message])
    const api = openDialog({ title, content: body, actions, onClose: () => finish(false) })
  })
}

export function promptDialog({ title, label, value = '', placeholder = '', inputType = 'text' }) {
  return new Promise((resolve) => {
    let settled = false
    const finish = (v) => {
      if (settled) return
      settled = true
      resolve(v)
    }
    const input = el('input', {
      class: 'field-input',
      type: inputType,
      value,
      placeholder,
      autocomplete: 'off',
    })
    const body = el('div', { class: 'form-field' }, [el('label', { class: 'field-label' }, [label]), input])
    let api
    const ok = () => {
      const v = input.value.trim()
      finish(v)
      api.close('ok')
    }
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') ok()
    })
    const actions = [
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { api.close('cancel'); finish(null) } }, ['Annuler']),
      el('button', { class: 'btn btn-primary', type: 'button', onClick: ok }, ['OK']),
    ]
    api = openDialog({ title, content: body, actions, onClose: () => finish(null) })
    setTimeout(() => input.focus(), 60)
    if (inputType === 'text') input.select()
  })
}

export function toast(message, { kind = 'info', duration = 2600 } = {}) {
  const box = el('div', { class: `toast toast-${kind}` }, [message])
  append(root(), box)
  requestAnimationFrame(() => box.classList.add('show'))
  setTimeout(() => {
    box.classList.remove('show')
    setTimeout(() => box.remove(), 300)
  }, duration)
}
