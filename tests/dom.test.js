import { describe, it, expect, beforeEach } from 'vitest'
import { el, append } from '../src/ui/dom.js'
import { promptDialog, confirmDialog } from '../src/ui/dialog.js'

function makeEl(tag) {
  const el = Object.assign(Object.create(globalThis.Node ? globalThis.Node.prototype : null), {
    tagName: (tag || '').toUpperCase(),
    style: {},
    dataset: {},
    className: '',
    attributes: {},
    children: [],
    listeners: {},
    classList: {
      _s: new Set(),
      add(...c) { c.forEach((x) => this._s.add(x)) },
      remove(...c) { c.forEach((x) => this._s.delete(x)) },
      toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c) },
      contains(c) { return this._s.has(c) },
    },
    setAttribute(k, v) { this.attributes[k] = String(v) },
    getAttribute(k) { return k in this.attributes ? this.attributes[k] : null },
    removeAttribute(k) { delete this.attributes[k] },
    addEventListener(type, fn) { this.listeners[type] = this.listeners[type] || []; this.listeners[type].push(fn) },
    removeEventListener(type, fn) {
      if (!this.listeners[type]) return
      this.listeners[type] = this.listeners[type].filter((f) => f !== fn)
    },
    dispatchEvent(type, ev = {}) {
      for (const fn of this.listeners[type] || []) fn(ev)
    },
    appendChild(child) { this.children.push(child); return child },
    removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); return child },
    remove() { this.parentNode && this.parentNode.removeChild(this) },
    focus() {},
    select() {},
    get firstChild() { return this.children[0] || null },
  })
  Object.defineProperty(el, 'textContent', {
    get() { return this._text || '' }, set(v) { this._text = String(v) },
  })
  return el
}

let appRoot

beforeEach(() => {
  appRoot = makeEl('div')
  globalThis.Node = function Node() {}
  globalThis.Node.prototype = {}
  globalThis.document = {
    body: makeEl('body'),
    documentElement: makeEl('html'),
    createElement: (t) => makeEl(t),
    createTextNode: (t) => ({ textContent: String(t) }),
    getElementById: () => appRoot,
    addEventListener() {},
    removeEventListener() {},
  }
})

describe('el() — liaison des événements', () => {
  it("attache onClick comme événement 'click' (minuscules)", () => {
    let called = 0
    const btn = el('button', { type: 'button', onClick: () => called++ })
    expect(Object.keys(btn.listeners)).toEqual(['click'])
    btn.dispatchEvent('click')
    expect(called).toBe(1)
  })

  it("attache onInput comme événement 'input'", () => {
    let called = 0
    const input = el('input', { type: 'text', onInput: () => called++ })
    expect(Object.keys(input.listeners)).toEqual(['input'])
    input.dispatchEvent('input')
    expect(called).toBe(1)
  })
})

describe('el() — attributs booléens faux', () => {
  it('disabled:false ne pose pas d’attribut disabled', async () => {
    const btn = el('button', { type: 'button', disabled: false, onClick: () => {} })
    expect(btn.getAttribute('disabled')).toBeNull()
  })

  it('disabled:true pose l’attribut disabled', async () => {
    const btn = el('button', { type: 'button', disabled: true })
    expect(btn.getAttribute('disabled')).toBe('true')
  })

  it('checked:false ne pose pas d’attribut checked', async () => {
    const input = el('input', { type: 'checkbox', checked: false })
    expect(input.getAttribute('checked')).toBeNull()
  })

  it('selected ne concerne que l’option correspondante', async () => {
    const a = el('option', { value: 'a', selected: false }, ['A'])
    const b = el('option', { value: 'b', selected: true }, ['B'])
    expect(a.getAttribute('selected')).toBeNull()
    expect(b.getAttribute('selected')).toBe('true')
  })
})

describe('append() — robustesse', () => {
  it('accepte un élément unique', async () => {
    const parent = el('div', {})
    const child = el('span', {}, ['x'])
    append(parent, child)
    expect(parent.children).toContain(child)
  })

  it('accepte un tableau vide sans récursion', async () => {
    const parent = el('div', {})
    expect(() => append(parent, [])).not.toThrow()
  })

  it('accepte une chaîne de caractères', async () => {
    const parent = el('div', {})
    append(parent, 'hello')
    expect(parent.children[0].textContent).toBe('hello')
  })

  it('gère les tableaux imbriqués', async () => {
    const parent = el('div', {})
    append(parent, [el('b', {}, ['1']), [el('i', {}, ['2'])]])
    expect(parent.children.length).toBe(2)
  })
})

describe('promptDialog()', () => {
  function dialogParts() {
    const card = appRoot.children[0].children[0]
    return {
      input: card.children[1].children[0].children[1],
      okBtn: card.children[2].children[1],
      cancelBtn: card.children[2].children[0],
    }
  }

  it('résout avec la valeur saisie au clic sur OK', async () => {
    const p = promptDialog({ title: 'Renommer', label: 'Nom', value: '' })
    await new Promise((r) => setTimeout(r, 10))
    const { input, okBtn } = dialogParts()
    input.value = 'Lyon'
    okBtn.dispatchEvent('click')
    expect(await p).toBe('Lyon')
  })

  it('résout avec la valeur à la touche Entrée', async () => {
    const p = promptDialog({ title: 'Renommer', label: 'Nom', value: 'Paris' })
    await new Promise((r) => setTimeout(r, 10))
    const { input } = dialogParts()
    input.value = 'Nice'
    input.dispatchEvent('keydown', { key: 'Enter' })
    expect(await p).toBe('Nice')
  })

  it('résout null quand on annule', async () => {
    const p = promptDialog({ title: 'Renommer', label: 'Nom', value: '' })
    await new Promise((r) => setTimeout(r, 10))
    const { cancelBtn } = dialogParts()
    cancelBtn.dispatchEvent('click')
    expect(await p).toBeNull()
  })
})

describe('confirmDialog()', () => {
  it('résout true au clic sur le bouton de confirmation', async () => {
    const p = confirmDialog({ title: 'Supprimer', message: 'Confirmer ?' })
    await new Promise((r) => setTimeout(r, 10))
    const card = appRoot.children[0].children[0]
    card.children[2].children[1].dispatchEvent('click')
    expect(await p).toBe(true)
  })

  it('résout false au clic sur Annuler', async () => {
    const p = confirmDialog({ title: 'Supprimer', message: 'Confirmer ?' })
    await new Promise((r) => setTimeout(r, 10))
    const card = appRoot.children[0].children[0]
    card.children[2].children[0].dispatchEvent('click')
    expect(await p).toBe(false)
  })
})
