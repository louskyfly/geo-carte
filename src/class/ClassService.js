import { uid } from '../utils/id.js'

const ROLE_KEY = 'gc_role'
const TEACHER_KEY = 'gc_teacher'
const STUDENT_KEY = 'gc_student'
const CLASSES_KEY = 'gc_classes'

export const TEACHER_CODE = '0212'

function lsGet(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function lsSet(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* stockage indisponible */
  }
}

export function getRole() {
  return lsGet(ROLE_KEY)
}

export function setRole(role) {
  lsSet(ROLE_KEY, role)
}

export function isTeacherAuthed() {
  return lsGet(TEACHER_KEY) === '1'
}

export function setTeacherAuthed(v) {
  lsSet(TEACHER_KEY, v ? '1' : null)
}

export function getStudentSession() {
  const raw = lsGet(STUDENT_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function setStudentSession(session) {
  lsSet(STUDENT_KEY, session ? JSON.stringify(session) : null)
}

export function loadClasses() {
  const raw = lsGet(CLASSES_KEY)
  if (!raw) return []
  try {
    const data = JSON.parse(raw)
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function saveClasses(classes) {
  lsSet(CLASSES_KEY, JSON.stringify(classes))
}

export function findClass(id) {
  return loadClasses().find((c) => c.id === id) || null
}

export function createClass(name, id) {
  const clean = String(name || '').trim()
  if (!clean) return { error: 'Donne un nom à la classe' }
  const classes = loadClasses()
  const cls = { id: id || uid('cls_'), name: clean, createdAt: Date.now(), students: [] }
  classes.push(cls)
  saveClasses(classes)
  return { class: cls }
}

export function deleteClass(id) {
  saveClasses(loadClasses().filter((c) => c.id !== id))
}

export function renameClass(id, name) {
  const clean = String(name || '').trim()
  if (!clean) return { error: 'Donne un nom à la classe' }
  const classes = loadClasses()
  const cls = classes.find((c) => c.id === id)
  if (cls) cls.name = clean
  saveClasses(classes)
  return {}
}

export function addStudent(classId, { nom, prenom, code }) {
  const classes = loadClasses()
  const cls = classes.find((c) => c.id === classId)
  if (!cls) return { error: 'Classe introuvable' }
  const n = String(nom || '').trim()
  const p = String(prenom || '').trim()
  const clean = String(code == null ? '' : code).trim()
  if (!n || !p) return { error: 'Nom et prénom sont obligatoires' }
  if (!/^\d{4}$/.test(clean)) return { error: 'Le code doit contenir exactement 4 chiffres' }
  if (cls.students.some((s) => s.code === clean)) return { error: 'Ce code est déjà utilisé dans cette classe' }
  const student = { id: uid('st_'), nom: n, prenom: p, code: clean, createdAt: Date.now() }
  cls.students.push(student)
  saveClasses(classes)
  return { student }
}

export function removeStudent(classId, studentId) {
  const classes = loadClasses()
  const cls = classes.find((c) => c.id === classId)
  if (!cls) return
  cls.students = cls.students.filter((s) => s.id !== studentId)
  saveClasses(classes)
}

export function classLink(id) {
  const base = typeof window !== 'undefined' && window.location && window.location.href
    ? window.location.href.split(/[?#]/)[0]
    : `${import.meta.env.BASE_URL || '/'}`
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}classe=${id}`
}

export function classFromUrl() {
  try {
    return new URLSearchParams(window.location.search).get('classe')
  } catch {
    return null
  }
}
