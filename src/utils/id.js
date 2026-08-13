export function uid(prefix = '') {
  const rand = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID().split('-')[0]
    : Math.random().toString(36).slice(2, 10)
  return prefix + rand
}

export function now() {
  return Date.now()
}

export function clone(value) {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value))
}
