import 'fake-indexeddb/auto'

const noop = () => {}

if (typeof globalThis.window === 'undefined') {
  globalThis.window = { addEventListener: noop, removeEventListener: noop }
}

if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    addEventListener: noop,
    removeEventListener: noop,
    createElement: () => ({
      click: noop,
      remove: noop,
    }),
    body: { appendChild: noop, removeChild: noop },
  }
}

if (typeof globalThis.URL.createObjectURL !== 'function') {
  globalThis.URL.createObjectURL = () => 'blob:fake'
  globalThis.URL.revokeObjectURL = noop
}

const storage = new Map()
globalThis.localStorage = {
  getItem: (k) => (storage.has(String(k)) ? storage.get(String(k)) : null),
  setItem: (k, v) => storage.set(String(k), String(v)),
  removeItem: (k) => storage.delete(String(k)),
  clear: () => storage.clear(),
  key: (i) => [...storage.keys()][i] ?? null,
  get length() { return storage.size },
}

if (!globalThis.window.location) {
  Object.defineProperty(globalThis.window, 'location', {
    value: { href: 'https://example.com/geo-carte/', search: '', origin: 'https://example.com', pathname: '/geo-carte/' },
    writable: true,
    configurable: true,
  })
}

if (typeof globalThis.navigator === 'undefined') {
  globalThis.navigator = { clipboard: undefined }
}
