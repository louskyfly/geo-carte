// Synchronisation entre appareils via Gun, sans compte ni serveur d'app.
// Le relais est celui qui héberge l'app (voir RELAYS ci-dessous) : pas de dépendance
// à un relais public. Les fiches élèves sont chiffrées (AES-GCM) avec une clé
// dérivée (PBKDF2) de l'identifiant de la classe : seule la classe concernée peut
// lire ses données.
import Gun from 'gun'

const NS = 'gc'
const VER = 'v1'
const PBKDF2_ITERATIONS = 100000
const SALT = 'geo-carte-class-salt'

// Relais de synchro : celui qui sert l'app (location.origin + '/gun'), surchargeable
// en dev via ?relay=http://localhost:4175/gun. Aucun relais public requis.
function defaultRelays() {
  try {
    if (typeof location !== 'undefined' && location.origin) {
      const override = new URLSearchParams(location.search).get('relay')
      if (override) return [override]
      return [location.origin + '/gun']
    }
  } catch (e) { /* environnement hors navigateur */ }
  return []
}
const RELAYS = defaultRelays()

function hasCrypto() {
  return typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.importKey === 'function'
}

const enc = new TextEncoder()
const dec = new TextDecoder()

function toB64(bytes) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function fromB64(s) {
  const bin = atob(s)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

class SyncService {
  constructor() {
    this.gun = null
    this._keys = new Map()
    this._status = { online: false, peers: 0 }
    this._statusCbs = new Set()
  }

  init() {
    if (this.gun) return
    try {
      this.gun = Gun({ peers: RELAYS })
    } catch (e) {
      console.warn('Synchro Gun indisponible', e)
      return
    }
    this.gun.on('hi', () => this._bumpPeer(1))
    this.gun.on('bye', () => this._bumpPeer(-1))
  }

  _bumpPeer(delta) {
    this._status.peers = Math.max(0, this._status.peers + delta)
    this._status.online = this._status.peers > 0
    for (const cb of this._statusCbs) {
      try { cb(this._status) } catch (e) { /* ignore */ }
    }
  }

  onStatus(cb) {
    this._statusCbs.add(cb)
    try { cb(this._status) } catch (e) { /* ignore */ }
    return () => { this._statusCbs.delete(cb) }
  }

  get online() {
    return this._status.online
  }

  // Clé déterministe par classe : identique sur tous les appareils de la classe.
  _keyFor(classId) {
    let p = this._keys.get(classId)
    if (!p) {
      p = (async () => {
        const base = await crypto.subtle.importKey('raw', enc.encode('geocarte-class:' + classId), 'PBKDF2', false, ['deriveKey'])
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: enc.encode(SALT), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
          base,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt', 'decrypt'],
        )
      })()
      this._keys.set(classId, p)
    }
    return p
  }

  async _encrypt(classId, data) {
    if (!hasCrypto()) return data
    try {
      const key = await this._keyFor(classId)
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)))
      return { iv: toB64(iv), ct: toB64(new Uint8Array(ct)) }
    } catch (e) {
      console.warn('Chiffrement impossible, envoi en clair', e)
      return data
    }
  }

  async _decrypt(classId, blob) {
    if (!blob || !hasCrypto()) return null
    try {
      if (typeof blob.iv !== 'string' || typeof blob.ct !== 'string') return null
      const key = await this._keyFor(classId)
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(blob.iv) }, key, fromB64(blob.ct))
      return JSON.parse(dec.decode(plain))
    } catch (e) {
      return null
    }
  }

  _students(classId) {
    return this.gun.get(NS).get(VER).get(classId).get('students')
  }

  _meta(classId) {
    return this.gun.get(NS).get(VER).get(classId).get('meta')
  }

  async pushClassMeta(classId, meta) {
    if (!this.gun) return
    try {
      const data = await this._encrypt(classId, { name: meta.name, createdAt: meta.createdAt })
      this._meta(classId).put(data)
    } catch (e) {
      console.warn('Envoi du nom de classe \u00E9chou\u00E9', e)
    }
  }

  // Une seule lecture du nom de la classe (pour créer le miroir local chez l'élève).
  getClassMeta(classId) {
    return new Promise((resolve) => {
      if (!this.gun) { resolve(null); return }
      let settled = false
      const done = (meta) => {
        if (settled) return
        settled = true
        resolve(meta)
      }
      let attempts = 0
      const tryOnce = () => {
        if (settled) return
        this._meta(classId).once((data) => {
          if (!data || typeof data !== 'object') return
          this._decrypt(classId, data).then((m) => done(m || null)).catch(() => {})
        })
      }
      tryOnce()
      const iv = setInterval(() => {
        if (++attempts >= 8) { clearInterval(iv); done(null); return }
        tryOnce()
      }, 1200)
      setTimeout(() => { clearInterval(iv); done(null) }, 8000)
    })
  }

  async pushStudent(classId, student) {
    if (!this.gun) return
    try {
      const data = await this._encrypt(classId, {
        nom: student.nom,
        prenom: student.prenom,
        code: student.code,
        createdAt: student.createdAt,
      })
      this._students(classId).get(student.id).put(data)
    } catch (e) {
      console.warn('Envoi de l\u2019\u00E9l\u00E8ve \u00E9chou\u00E9', e)
    }
  }

  removeStudent(classId, studentId) {
    if (!this.gun) return
    this._students(classId).get(studentId).put(null)
  }

  removeClass(classId) {
    if (!this.gun) return
    this.gun.get(NS).get(VER).get(classId).put(null)
  }

  // Reçoit les fiches de la classe en temps réel : cb(Map<id, fiche>) à chaque changement.
  subscribeStudents(classId, cb) {
    if (!this.gun) {
      try { cb(new Map()) } catch (e) { /* ignore */ }
      return () => {}
    }
    const records = new Map()
    let busy = false
    let pending = false
    const deliver = () => {
      if (busy) { pending = true; return }
      busy = true
      Promise.all([...records.entries()].map(async ([id, blob]) => {
        const rec = await this._decrypt(classId, blob)
        return rec && typeof rec === 'object' ? [id, { id, ...rec }] : null
      })).then((pairs) => {
        busy = false
        try { cb(new Map(pairs.filter(Boolean))) } catch (e) { /* ignore */ }
        if (pending) { pending = false; deliver() }
      })
    }
    const chain = this._students(classId).map()
    chain.on((value, id) => {
      if (value === null || value === undefined) {
        records.delete(id)
        deliver()
        return
      }
      if (typeof value !== 'object') return
      records.set(id, value)
      deliver()
    })
    return () => {
      try { chain.off() } catch (e) { /* ignore */ }
    }
  }
}

export const sync = new SyncService()
