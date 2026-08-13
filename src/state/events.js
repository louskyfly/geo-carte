export const bus = {
  _handlers: new Map(),
  on(topic, fn) {
    if (!this._handlers.has(topic)) this._handlers.set(topic, new Set())
    this._handlers.get(topic).add(fn)
    return () => this.off(topic, fn)
  },
  off(topic, fn) {
    const set = this._handlers.get(topic)
    if (set) set.delete(fn)
  },
  emit(topic, payload) {
    const set = this._handlers.get(topic)
    if (!set) return
    for (const fn of [...set]) {
      try {
        fn(payload)
      } catch (err) {
        console.error(`[bus] handler error on ${topic}`, err)
      }
    }
  },
}
