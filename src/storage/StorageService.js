import { uid, clone } from '../utils/id.js'

const DB_NAME = 'geo-carte-db'
const DB_VERSION = 2

let dbPromise = null

function open() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('maps')) db.createObjectStore('maps', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => {
      dbPromise = null
      reject(req.error)
    }
    req.onblocked = () => { /* ignore */ }
  })
  return dbPromise
}

async function run(storeName, mode, fn) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    const store = tx.objectStore(storeName)
    const req = fn(store)
    tx.oncomplete = () => resolve(req && req.result)
    tx.onerror = () => reject(tx.error || req.error)
    tx.onabort = () => reject(tx.error || new Error('transaction aborted'))
  })
}

function putRequest(storeName, value) {
  return run(storeName, 'readwrite', (s) => s.put(value))
}

function getRequest(storeName, key) {
  return run(storeName, 'readonly', (s) => s.get(key))
}

function delRequest(storeName, key) {
  return run(storeName, 'readwrite', (s) => s.delete(key))
}

function getAllRequest(storeName) {
  return run(storeName, 'readonly', (s) => s.getAll())
}

// ------------------------------------------------------------------
// Maps — API demandée par le cahier des charges
// ------------------------------------------------------------------

export async function createMap(doc) {
  const d = clone(doc)
  d.createdAt = d.createdAt || Date.now()
  d.updatedAt = Date.now()
  await putRequest('maps', d)
  return d
}

export async function saveMap(doc) {
  const d = clone(doc)
  d.updatedAt = Date.now()
  await putRequest('maps', d)
  return d
}

export async function updateMap(doc) {
  return saveMap(doc)
}

export async function getMaps() {
  const all = await getAllRequest('maps')
  all.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
  return all
}

export async function getMap(id) {
  return getRequest('maps', id)
}

export async function deleteMap(id) {
  await delRequest('maps', id)
  await delRequest('drafts', id).catch(() => {})
}

export async function duplicateMap(doc) {
  const d = clone(doc)
  d.id = uid('map_')
  d.createdAt = Date.now()
  d.updatedAt = Date.now()
  d.name = `${doc.name} (copie)`
  await putRequest('maps', d)
  return d
}

// ------------------------------------------------------------------
// Drafts — mécanisme anti-perte
// ------------------------------------------------------------------

export async function saveDraft(doc) {
  if (!doc) return
  const d = clone(doc)
  await putRequest('drafts', d)
  return d
}

export async function getDraft(id) {
  return getRequest('drafts', id)
}

export async function deleteDraft(id) {
  await delRequest('drafts', id).catch(() => {})
}

// ------------------------------------------------------------------
// Assets — fonds personnalisés (images locales)
// ------------------------------------------------------------------

export async function putAsset(blob) {
  const id = uid('ast_')
  await putRequest('assets', { id, blob, createdAt: Date.now() })
  return id
}

export async function getAsset(id) {
  return getRequest('assets', id)
}

export async function deleteAsset(id) {
  if (id) await delRequest('assets', id).catch(() => {})
}

export async function deleteAssets(ids) {
  for (const id of ids) {
    if (id) await deleteAsset(id)
  }
}

export { open as openStorage, DB_NAME }
