export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null) continue
    if (key === 'class') node.className = value
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value)
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value)
    else if (key === 'dataset') Object.assign(node.dataset, value)
    else if (key === 'html') node.innerHTML = value
    else if (key === 'text') node.textContent = value
    else if (key === 'value') node.value = value
    else if (value === false) continue
    else node.setAttribute(key, value)
  }
  append(node, children)
  return node
}

export function append(node, children) {
  if (children == null) return node
  const list =
    Array.isArray(children)
      ? children
      : typeof children === 'string' || typeof children === 'number'
        ? [children]
        : typeof children[Symbol.iterator] === 'function'
          ? children
          : [children]
  for (const child of list) {
    if (child == null) continue
    if (Array.isArray(child)) append(node, child)
    else if (typeof child === 'string' || typeof child === 'number') node.appendChild(document.createTextNode(String(child)))
    else if (child instanceof Node) node.appendChild(child)
  }
  return node
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild)
  return node
}

export function button(label, opts = {}) {
  const b = el('button', {
    class: `btn ${opts.variant ? 'btn-' + opts.variant : ''} ${opts.class || ''}`,
    type: 'button',
    'aria-label': opts.aria || (typeof label === 'string' ? label : ''),
    disabled: opts.disabled || false,
    onClick: opts.onClick,
  })
  append(b, typeof label === 'string' ? [label] : [label])
  return b
}

export function iconButton(icon, label, onClick, opts = {}) {
  return el('button', {
    class: `icon-btn ${opts.class || ''} ${opts.active ? 'active' : ''}`,
    type: 'button',
    'aria-label': label,
    title: label,
    onClick,
  }, [icon])
}
