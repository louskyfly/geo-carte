import { el, append, clear } from '../ui/dom.js'
import { bus } from '../state/events.js'
import { store } from '../state/store.js'
import { LayerService } from '../layers/LayerService.js'
import { LegendService } from '../legend/LegendService.js'
import { figCaption } from '../models/figureModel.js'
import { SYMBOLS, HATCH_TYPES, DASH_TYPES } from '../models/figureModel.js'
import { confirmDialog, promptDialog } from '../ui/dialog.js'
import { showMenu } from '../ui/menu.js'
import { deepMerge } from '../layers/LayerService.js'

function applyStyleLive(figId, patch) {
  const found = LayerService.findFigure(store.doc, figId)
  if (!found) return
  store.beginChange('style-' + figId, 'style-' + figId)
  deepMerge(found.figure.style, patch)
  store.endChange('style-live', { silent: true })
  const engine = window.__gcEngine
  if (engine) engine.updateFigureStyle(figId, found.figure)
}

function colorField(label, value, onChange) {
  const swatch = el('span', { class: 'color-swatch', style: { background: value } })
  const input = el('input', { type: 'color', value: value, class: 'color-picker', onInput: (e) => { swatch.style.background = e.target.value; onChange(e.target.value) } })
  return el('div', { class: 'style-field' }, [
    el('span', { class: 'style-label' }, [label]),
    el('span', { class: 'style-control' }, [swatch, input]),
  ])
}

function rangeField(label, value, min, max, step, onChange, fmt) {
  const out = el('span', { class: 'range-out' }, [fmt ? fmt(value) : Math.round(value * 10) / 10])
  const input = el('input', { type: 'range', min, max, step, value, onInput: (e) => { out.textContent = fmt ? fmt(e.target.value) : e.target.value; onChange(Number(e.target.value)) } })
  return el('div', { class: 'style-field' }, [
    el('span', { class: 'style-label' }, [label]),
    el('span', { class: 'style-control range' }, [input, out]),
  ])
}

function toggleField(label, value, onChange) {
  const input = el('input', { type: 'checkbox', class: 'toggle-input', checked: value, onChange: (e) => onChange(e.target.checked) })
  const track = el('span', { class: 'toggle-track' }, [input, el('span', { class: 'toggle-thumb' })])
  return el('label', { class: 'style-field toggle-row' }, [el('span', { class: 'style-label' }, [label]), track])
}

function selectField(label, value, options, onChange) {
  const input = el('select', { class: 'select-field', onChange: (e) => onChange(e.target.value) })
  for (const [val, text] of Object.entries(options)) {
    append(input, el('option', { value: val, selected: String(val) === String(value) }, [text]))
  }
  return el('div', { class: 'style-field' }, [el('span', { class: 'style-label' }, [label]), input])
}

export function FigureEditor(host, actions) {
  const root = el('div', { class: 'figure-editor' })
  host.appendChild(root)

  function render() {
    clear(root)
    const sel = store.getSelectedFigure()
    if (!sel) return
    const { figure: fig, layer } = sel
    const s = fig.style

    // contextual bar
    const bar = el('div', { class: 'selection-bar' }, [
      el('span', { class: 'sel-kind' }, [figCaption(fig)]),
      el('span', { class: 'spacer' }),
      barBtn('\u{1F3A8}', 'Style', () => openStyleSheet(fig)),
      barBtn('\u270E', 'Titre', () => editTitle(fig)),
      barBtn('\u{1F500}', 'Dupliquer', () => duplicate(fig)),
      barBtn('\u2192', 'Zoomer', () => actions.fitToFigure(fig.id)),
      barBtn('\u{1F5D1}', 'Supprimer', () => removeFigure(fig, layer), 'danger'),
    ])
    append(root, bar)
  }

  function barBtn(icon, label, onClick, variant = '') {
    return el('button', { class: `sel-btn ${variant}`, type: 'button', 'aria-label': label, title: label, onClick }, [icon, el('span', { class: 'sel-btn-label' }, [label])])
  }

  async function editTitle(fig) {
    const title = await promptDialog({ title: 'Titre de la figure', label: 'Titre', value: fig.meta.title || '' })
    if (title == null) return
    store.beginChange('fig-title-' + fig.id)
    LayerService.updateFigureMeta(store.doc, selLayerId(fig), fig.id, { title })
    if (fig.addToLegend) {
      fig.legendName = title || fig.legendName
      LegendService.syncAutoEntries(store.doc)
    }
    store.endChange('figure')
  }

  function selLayerId(fig) {
    const found = LayerService.findFigure(store.doc, fig.id)
    return found ? found.layer.id : store.activeLayerId
  }

  function duplicate(fig) {
    store.beginChange('fig-dup-' + fig.id)
    const copy = LayerService.duplicateFigure(store.doc, selLayerId(fig), fig.id)
    if (copy && fig.addToLegend) {
      copy.addToLegend = true
      copy.legendName = fig.legendName
      LegendService.syncAutoEntries(store.doc)
    }
    store.endChange('figure')
    store.selectFigure(copy ? copy.id : null)
  }

  async function removeFigure(fig, layer) {
    const ok = await confirmDialog({ title: 'Supprimer la figure', message: `Supprimer « ${figCaption(fig)} » ?` })
    if (!ok) return
    store.beginChange('fig-del-' + fig.id)
    LayerService.removeFigure(store.doc, layer.id, fig.id)
    LegendService.syncAutoEntries(store.doc)
    store.endChange('figure')
    store.clearSelection()
    actions.commit()
  }

  function openStyleSheet(fig) {
    actions.openStyleSheet(fig)
  }

  const off1 = bus.on('selection:changed', () => render())
  const off2 = bus.on('doc:changed', () => render())

  render()

  return {
    el: root,
    destroy() {
      off1(); off2()
      root.remove()
    },
  }
}

export function StyleSheet(host, actions) {
  const root = el('div', { class: 'style-sheet' })
  host.appendChild(root)

  let current = null

  function open(fig) {
    current = fig
    render()
    root.classList.add('open')
  }

  function close() {
    current = null
    root.classList.remove('open')
  }

  function sectionTitle(text) {
    return el('div', { class: 'sheet-section-title' }, [text])
  }

  function render() {
    clear(root)
    if (!current) return
    const fig = current
    const s = fig.style

    const head = el('div', { class: 'sheet-head' }, [
      el('span', { class: 'sheet-title' }, ['Style — ' + figCaption(fig)]),
      el('button', { class: 'sheet-close', type: 'button', 'aria-label': 'Fermer', onClick: close }, ['\u2715']),
    ])
    const body = el('div', { class: 'sheet-body' })
    const sections = []

    const figId = fig.id

    if (fig.kind === 'point') {
      const p = s.point || {}
      sections.push(
        sectionTitle('Forme'),
        colorField('Couleur', p.color, (v) => applyStyleLive(figId, { point: { color: v } })),
        rangeField('Taille', p.size, 6, 48, 1, (v) => applyStyleLive(figId, { point: { size: v } }), (v) => `${v} px`),
        rangeField('Opacité', p.opacity == null ? 1 : p.opacity, 0, 1, 0.05, (v) => applyStyleLive(figId, { point: { opacity: v } }), (v) => Math.round(v * 100) + '%'),
        colorField('Contour', p.strokeColor, (v) => applyStyleLive(figId, { point: { strokeColor: v } })),
        rangeField('Épaisseur contour', p.strokeWidth, 0, 8, 0.5, (v) => applyStyleLive(figId, { point: { strokeWidth: v } })),
        selectField('Symbole', p.symbol, Object.fromEntries(Object.entries(SYMBOLS).map(([k, v]) => [k, v.label])), (v) => {
          applyStyleLive(figId, { point: { symbol: v, glyph: SYMBOLS[v].glyph } })
        }),
        selectField('Forme (si symbole « point »)', p.shape || 'circle', { circle: 'Cercle', square: 'Carré', triangle: 'Triangle', diamond: 'Losange', star: 'Étoile' }, (v) => applyStyleLive(figId, { point: { shape: v, symbol: 'point' } })),
        rangeField('Rotation', p.rotation || 0, 0, 360, 5, (v) => applyStyleLive(figId, { point: { rotation: v } }), (v) => `${v}°`),
      )
    }

    if (fig.kind === 'circle') {
      sections.push(
        sectionTitle('Cercle'),
        colorField('Remplissage', s.fill.color, (v) => applyStyleLive(figId, { fill: { color: v } })),
        rangeField('Transparence du remplissage', s.fill.opacity, 0, 1, 0.05, (v) => applyStyleLive(figId, { fill: { opacity: v } }), (v) => Math.round(v * 100) + '%'),
        rangeField('Rayon (km)', (fig.radiusMeters || 40000) / 1000, 1, 2000, 1, (v) => applyStyleLive(figId, { radiusMeters: v * 1000 }), (v) => `${v} km`),
        colorField('Contour', s.stroke.color, (v) => applyStyleLive(figId, { stroke: { color: v } })),
        rangeField('Épaisseur du contour', s.stroke.width, 0, 12, 0.5, (v) => applyStyleLive(figId, { stroke: { width: v } })),
      )
    }

    if (['line', 'arrow', 'measure'].includes(fig.kind)) {
      sections.push(
        sectionTitle('Ligne'),
        colorField('Couleur', s.stroke.color, (v) => applyStyleLive(figId, { stroke: { color: v } })),
        rangeField('Épaisseur', s.stroke.width, 1, 16, 0.5, (v) => applyStyleLive(figId, { stroke: { width: v } })),
        rangeField('Opacité', s.stroke.opacity == null ? 1 : s.stroke.opacity, 0, 1, 0.05, (v) => applyStyleLive(figId, { stroke: { opacity: v } }), (v) => Math.round(v * 100) + '%'),
        selectField('Type de ligne', s.stroke.dash, DASH_TYPES, (v) => applyStyleLive(figId, { stroke: { dash: v } })),
      )
      if (fig.kind === 'arrow' || fig.kind === 'line') {
        sections.push(
          toggleField('Flèche au début', !!(s.line && s.line.arrowStart), (v) => applyStyleLive(figId, { line: { arrowStart: v } })),
          toggleField('Flèche à la fin', !!(s.line && s.line.arrowEnd), (v) => applyStyleLive(figId, { line: { arrowEnd: v } })),
          rangeField('Taille de la flèche', s.line && s.line.headSize || 18, 8, 40, 1, (v) => applyStyleLive(figId, { line: { headSize: v } }), (v) => `${v} px`),
        )
      }
    }

    if (['polygon', 'rectangle', 'surface'].includes(fig.kind)) {
      sections.push(
        sectionTitle('Surface'),
        colorField('Remplissage', s.fill.color, (v) => applyStyleLive(figId, { fill: { color: v } })),
        rangeField('Transparence', s.fill.opacity, 0, 1, 0.05, (v) => applyStyleLive(figId, { fill: { opacity: v } }), (v) => Math.round(v * 100) + '%'),
        colorField('Contour', s.stroke.color, (v) => applyStyleLive(figId, { stroke: { color: v } })),
        rangeField('Épaisseur du contour', s.stroke.width, 0, 12, 0.5, (v) => applyStyleLive(figId, { stroke: { width: v } })),
      )
    }

    if (fig.kind === 'hatch') {
      sections.push(
        sectionTitle('Hachures'),
        selectField('Type', s.hatch.type, HATCH_TYPES, (v) => applyStyleLive(figId, { hatch: { type: v } })),
        colorField('Couleur', s.hatch.color, (v) => applyStyleLive(figId, { hatch: { color: v } })),
        rangeField('Épaisseur', s.hatch.width, 0.5, 8, 0.5, (v) => applyStyleLive(figId, { hatch: { width: v } }), (v) => `${v} px`),
        rangeField('Espacement', s.hatch.spacing, 3, 30, 1, (v) => applyStyleLive(figId, { hatch: { spacing: v } }), (v) => `${v} px`),
        rangeField('Angle', s.hatch.angle || 45, -90, 90, 5, (v) => applyStyleLive(figId, { hatch: { angle: v } }), (v) => `${v}°`),
        rangeField('Opacité', s.hatch.opacity, 0, 1, 0.05, (v) => applyStyleLive(figId, { hatch: { opacity: v } }), (v) => Math.round(v * 100) + '%'),
      )
    }

    if (fig.kind === 'dots') {
      sections.push(
        sectionTitle('Pointillés'),
        colorField('Couleur', s.dot.color, (v) => applyStyleLive(figId, { dot: { color: v } })),
        rangeField('Taille', s.dot.radius, 0.5, 8, 0.5, (v) => applyStyleLive(figId, { dot: { radius: v } }), (v) => `${v} px`),
        rangeField('Espacement', s.dot.spacing, 4, 30, 1, (v) => applyStyleLive(figId, { dot: { spacing: v } }), (v) => `${v} px`),
        rangeField('Opacité', s.dot.opacity, 0, 1, 0.05, (v) => applyStyleLive(figId, { dot: { opacity: v } }), (v) => Math.round(v * 100) + '%'),
      )
    }

    if (fig.kind === 'text') {
      sections.push(
        sectionTitle('Texte'),
        el('div', { class: 'style-field' }, [
          el('span', { class: 'style-label' }, ['Contenu']),
          el('textarea', { class: 'textarea-field', rows: 2, onInput: (e) => applyStyleLive(figId, { text: { content: e.target.value } }) }, [s.text.content || '']),
        ]),
        rangeField('Taille', s.text.size, 8, 72, 1, (v) => applyStyleLive(figId, { text: { size: v } }), (v) => `${v} px`),
        colorField('Couleur', s.text.color, (v) => applyStyleLive(figId, { text: { color: v } })),
        toggleField('Gras', !!s.text.bold, (v) => applyStyleLive(figId, { text: { bold: v } })),
        toggleField('Italique', !!s.text.italic, (v) => applyStyleLive(figId, { text: { italic: v } })),
        colorField('Fond', s.text.background || '#ffffff', (v) => applyStyleLive(figId, { text: { background: v } })),
        toggleField('Contour / halo', !!s.text.halo, (v) => applyStyleLive(figId, { text: { halo: v ? '#ffffff' : null, haloWidth: 3 } })),
      )
    }

    // legend section for all
    sections.push(
      sectionTitle('Légende'),
      toggleField('Ajouter à la légende', !!fig.addToLegend, (v) => {
        store.beginChange('fig-leg-' + fig.id)
        LayerService.setFigureLegend(store.doc, selLayerId(fig), fig.id, v, v && fig.addToLegend ? fig.legendName : fig.legendName)
        if (v && !fig.legendName) fig.legendName = figCaption(fig)
        LegendService.syncAutoEntries(store.doc)
        store.endChange('figure')
      }),
      toggleField('Verrouiller ce calque', false, (v) => {
        const found = LayerService.findFigure(store.doc, fig.id)
        if (found) {
          store.beginChange('fig-lock')
          found.layer.locked = v
          store.endChange('layer')
        }
      }),
    )

    append(body, sections)
    append(root, [head, body])

    const foot = el('div', { class: 'sheet-foot' }, [
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => {
        const found = LayerService.findFigure(store.doc, fig.id)
        if (found && actions.fitToFigure) actions.fitToFigure(fig.id)
      } }, ['Zoomer sur la figure']),
      el('button', { class: 'btn btn-ghost', type: 'button', onClick: close }, ['Fermer']),
    ])
    append(root, foot)
  }

  function selLayerId(fig) {
    const found = LayerService.findFigure(store.doc, fig.id)
    return found ? found.layer.id : store.activeLayerId
  }

  const off = bus.on('doc:changed', () => { if (current) render() })

  return {
    el: root,
    open,
    close,
    destroy() { off(); root.remove() },
  }
}
