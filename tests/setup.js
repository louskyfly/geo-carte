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
