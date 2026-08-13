import { describe, it, expect } from 'vitest'

class NodeBase {
  constructor() { this.children = []; this.parentNode = null; this.style = {}; this.dataset = {} }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child }
  removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) { child.parentNode = null; this.children.splice(i, 1) } return child }
  remove() { this.parentNode && this.parentNode.removeChild(this) }
  get firstChild() { return this.children[0] || null }
}

function makeEl(tag) {
  const el = new NodeBase()
  el.tagName = (tag || '').toUpperCase()
  el.classList = {
    _s: new Set(),
    add(...c) { c.forEach((x) => this._s.add(x)) },
    remove(...c) { c.forEach((x) => this._s.delete(x)) },
    toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c) },
    contains(c) { return this._s.has(c) },
  }
  el.addEventListener = () => {}
  el.removeEventListener = () => {}
  el.setAttribute = () => {}
  el.getAttribute = () => null
  el.querySelector = () => null
  el.querySelectorAll = () => []
  el.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 40, width: 100, height: 40 })
  el.scrollIntoView = () => {}
  el.click = () => {}
  el.focus = () => {}
  el.select = () => {}
  el.contains = () => false
  el.closest = () => null
  Object.defineProperty(el, 'innerHTML', {
    get() { return this._inner || '' }, set(v) { this._inner = v },
  })
  Object.defineProperty(el, 'textContent', {
    get() { return this._text || '' }, set(v) { this._text = String(v) },
  })
  Object.defineProperty(el, 'value', {
    get() { return this._value || '' }, set(v) { this._value = v },
  })
  Object.defineProperty(el, 'offsetWidth', { get() { return 100 } })
  Object.defineProperty(el, 'offsetHeight', { get() { return 40 } })
  return el
}

describe('Chargement de l’application (page blanche)', () => {
  it('charge le module et rend l’accueil sans erreur', async () => {
    globalThis.Node = NodeBase
    const body = makeEl('body')
    const appRoot = makeEl('div')
    appRoot.id = 'app'
    const overlayRoot = makeEl('div')
    overlayRoot.id = 'overlay-root'

    globalThis.document = {
      body,
      documentElement: makeEl('html'),
      createElement: (t) => makeEl(t),
      createTextNode: (t) => ({ textContent: String(t) }),
      getElementById: (id) => (id === 'app' ? appRoot : id === 'overlay-root' ? overlayRoot : null),
      addEventListener() {},
      removeEventListener() {},
      get fullscreenElement() { return null },
      exitFullscreen() {},
    }
    globalThis.window = { addEventListener() {}, removeEventListener() {}, innerWidth: 1280, innerHeight: 800 }
    globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0)
    if (globalThis.URL) {
      globalThis.URL.createObjectURL = () => 'blob:x'
      globalThis.URL.revokeObjectURL = () => {}
    }

    const app = await import('../src/app.js')
    await app.init()
    expect(appRoot.children.length).toBeGreaterThan(0)
  })
})
