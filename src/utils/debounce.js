export function debounce(fn, wait) {
  let t = null
  return function (...args) {
    if (t) clearTimeout(t)
    t = setTimeout(() => {
      t = null
      fn.apply(this, args)
    }, wait)
  }
}

export function throttle(fn, wait) {
  let last = 0
  let pending = null
  return function (...args) {
    const nowMs = Date.now()
    const remaining = wait - (nowMs - last)
    if (remaining <= 0) {
      last = nowMs
      fn.apply(this, args)
    } else if (!pending) {
      pending = setTimeout(() => {
        pending = null
        last = Date.now()
        fn.apply(this, args)
      }, remaining)
    }
  }
}
