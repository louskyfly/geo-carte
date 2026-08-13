import { bus } from './events.js'
import { clone, now } from '../utils/id.js'
import { debounce } from '../utils/debounce.js'
import { touchDoc } from '../models/mapModel.js'
import { saveMap, saveDraft, getDraft, deleteDraft } from '../storage/StorageService.js'

const HISTORY_LIMIT = 60
const MERGE_WINDOW = 1800

class Store {
  constructor() {
    this.screen = 'home'
    this.doc = null
    this.selectedFigureId = null
    this.activeLayerId = null
    this.activeTool = 'navigate'
    this.presentation = false
    this.muette = false
    this.undoStack = []
    this.redoStack = []
    this.dirty = false
    this.savedAt = null
    this.saving = false
    this.thumbnailPending = false

    this._autosave = debounce(() => this.saveDoc(), 700)
    this._draftsave = debounce(() => this._writeDraft(), 350)

    window.addEventListener('pagehide', () => this.saveDoc(true))
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && this.dirty) this.saveDoc(true)
    })
  }

  // ----- navigation -----
  openMap(doc) {
    this.doc = doc
    this.undoStack = []
    this.redoStack = []
    this.selectedFigureId = null
    this.activeLayerId = doc.layers.length ? doc.layers[0].id : null
    this.activeTool = 'navigate'
    this.presentation = false
    this.muette = false
    this.dirty = false
    this.savedAt = now()
    this.screen = 'editor'
    this._writeDraft()
    bus.emit('doc:opened', { doc })
    bus.emit('screen:changed', { screen: 'editor' })
  }

  setScreen(screen) {
    if (this.screen === screen) return
    if (this.doc && this.dirty) this.saveDoc(true)
    this.screen = screen
    if (screen === 'home') {
      this.doc = null
      this.selectedFigureId = null
    }
    bus.emit('screen:changed', { screen })
  }

  // ----- history -----
  beginChange(mergeKey = null) {
    const prev = clone(this.doc)
    const last = this.undoStack[this.undoStack.length - 1]
    const canMerge = last && mergeKey && last.mergeKey === mergeKey && (now() - last.ts) < MERGE_WINDOW
    if (canMerge) {
      last.snapshot = prev
      last.ts = now()
    } else {
      this.undoStack.push({ snapshot: prev, ts: now(), mergeKey })
    }
    if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift()
    this.redoStack = []
  }

  endChange(reason = 'edit', opts = {}) {
    const { silent = false } = opts
    touchDoc(this.doc)
    this.dirty = true
    if (!silent) bus.emit('doc:changed', { doc: this.doc, reason })
    this._autosave()
    this._draftsave()
  }

  undo() {
    if (!this.undoStack.length || !this.doc) return
    const entry = this.undoStack.pop()
    this.redoStack.push({ snapshot: clone(this.doc), ts: now(), mergeKey: null })
    this.doc = entry.snapshot
    this._afterRestore()
    bus.emit('doc:changed', { doc: this.doc, reason: 'undo' })
  }

  redo() {
    if (!this.redoStack.length || !this.doc) return
    const entry = this.redoStack.pop()
    this.undoStack.push({ snapshot: clone(this.doc), ts: now(), mergeKey: null })
    this.doc = entry.snapshot
    this._afterRestore()
    bus.emit('doc:changed', { doc: this.doc, reason: 'redo' })
  }

  _afterRestore() {
    if (this.activeLayerId && !this.doc.layers.some((l) => l.id === this.activeLayerId)) {
      this.activeLayerId = this.doc.layers.length ? this.doc.layers[0].id : null
    }
    if (this.selectedFigureId) {
      const still = this.doc.layers.some((l) => (l.figures || []).some((f) => f.id === this.selectedFigureId))
      if (!still) this.selectedFigureId = null
    }
    touchDoc(this.doc)
    this.dirty = true
    this._autosave()
  }

  canUndo() { return this.undoStack.length > 0 }
  canRedo() { return this.redoStack.length > 0 }

  // ----- selection -----
  selectFigure(id) {
    if (this.selectedFigureId === id) return
    this.selectedFigureId = id
    bus.emit('selection:changed', { figureId: id })
  }

  clearSelection() {
    if (!this.selectedFigureId) return
    this.selectedFigureId = null
    bus.emit('selection:changed', { figureId: null })
  }

  getSelectedFigure() {
    if (!this.doc || !this.selectedFigureId) return null
    for (const layer of this.doc.layers) {
      const fig = (layer.figures || []).find((f) => f.id === this.selectedFigureId)
      if (fig) return { figure: fig, layer }
    }
    return null
  }

  // ----- layers -----
  setActiveLayer(id) {
    this.activeLayerId = id
    bus.emit('layer:active', { layerId: id })
  }

  // ----- tools -----
  setTool(tool) {
    this.activeTool = tool
    if (tool !== 'navigate') this.clearSelection()
    bus.emit('tool:changed', { tool })
  }

  // ----- view / presentation -----
  setPresentation(on) {
    this.presentation = on
    bus.emit('presentation:changed', { on })
  }

  setMuette(on) {
    this.muette = on
    bus.emit('muette:changed', { on })
  }

  setViewToDoc(view) {
    this.doc.view = view
    this._draftsave()
  }

  // ----- save -----
  async saveDoc(force = false) {
    if (!this.doc) return
    if (this.saving) return
    this.saving = true
    try {
      if (force) this._autosave.cancel?.()
      this._draftsave.cancel?.()
      this.doc.updatedAt = now()
      await saveMap(this.doc)
      this.savedAt = now()
      this.dirty = false
      bus.emit('doc:saved', { doc: this.doc })
    } finally {
      this.saving = false
    }
  }

  async _writeDraft() {
    if (!this.doc) return
    try {
      const draft = { ...clone(this.doc), thumbnail: undefined }
      await saveDraft(draft)
    } catch (err) {
      console.error('draft save failed', err)
    }
  }

  async requestRecovery() {
    if (!this.doc) return null
    try {
      const draft = await getDraft(this.doc.id)
      if (draft && draft.updatedAt > (this.doc.updatedAt || 0)) return draft
    } catch { /* ignore */ }
    return null
  }

  async restoreDraft() {
    const draft = await this.requestRecovery()
    if (draft) {
      this.doc = draft
      bus.emit('doc:changed', { doc: this.doc, reason: 'restore' })
      return true
    }
    return false
  }

  async discardDraft() {
    if (this.doc) await deleteDraft(this.doc.id)
  }

  // ----- thumbnail -----
  async setThumbnail(dataUrl) {
    if (!this.doc || !dataUrl || this.doc.thumbnail === dataUrl) return
    this.doc.thumbnail = dataUrl
    try {
      await saveMap(this.doc)
    } catch { /* best-effort */ }
  }
}

export const store = new Store()
