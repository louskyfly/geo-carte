import { el, append, clear } from '../ui/dom.js'
import { openDialog, confirmDialog, promptDialog, toast } from '../ui/dialog.js'
import { showMenu } from '../ui/menu.js'
import { bus } from '../state/events.js'
import { qrSvg } from '../class/qr.js'
import { sync } from '../class/SyncService.js'
import { mergeStudents } from '../class/ClassMerge.js'
import {
  TEACHER_CODE,
  getRole,
  setRole,
  isTeacherAuthed,
  setTeacherAuthed,
  getStudentSession,
  setStudentSession,
  loadClasses,
  findClass,
  createClass,
  deleteClass,
  renameClass,
  addStudent,
  removeStudent,
  classLink,
  classFromUrl,
} from '../class/ClassService.js'

export function initClassFlow({ overlayRoot }) {
  let dashboard = null

  function codeInput(placeholder = '') {
    const input = el('input', {
      class: 'field-input code-input',
      type: 'text',
      inputMode: 'numeric',
      placeholder,
      maxlength: '4',
      autocomplete: 'off',
    })
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 4)
    })
    return input
  }

  function findSessionStudent() {
    const session = getStudentSession()
    if (!session) return null
    const cls = findClass(session.classId)
    const st = cls && cls.students.find((s) => s.id === session.studentId)
    return st ? { cls, student: st } : null
  }

  // ---------- Formulaire élève ----------
  function studentFormDialog({ fixedClassId, title, submitLabel }) {
    return new Promise((resolve) => {
      const classes = loadClasses()
      let settled = false
      const finish = (v) => {
        if (settled) return
        settled = true
        resolve(v)
      }

      const prenom = el('input', { class: 'field-input', type: 'text', placeholder: 'Prénom', autocomplete: 'off' })
      const nom = el('input', { class: 'field-input', type: 'text', placeholder: 'Nom', autocomplete: 'off' })
      const code = codeInput('\u2022\u2022\u2022\u2022')
      const err = el('div', { class: 'form-error' })

      let select = null
      let canPickClass = false
      const classField = el('div', { class: 'form-field' })
      if (!fixedClassId) {
        if (classes.length) {
          canPickClass = true
          select = el('select', { class: 'field-input', 'aria-label': 'Classe' })
          for (const c of classes) select.appendChild(el('option', { value: c.id }, [c.name]))
          append(classField, [el('label', { class: 'field-label' }, ['Classe']), select])
        } else {
          append(classField, el('p', { class: 'field-hint' }, ['Aucune classe pour le moment. Demande à ton prof de créer une classe.']))
        }
      } else {
        const cls = findClass(fixedClassId)
        if (cls) {
          canPickClass = true
          append(classField, [el('label', { class: 'field-label' }, ['Classe']), el('div', { class: 'field-static' }, [cls.name])])
        } else {
          append(classField, el('p', { class: 'field-hint' }, ['Cette classe n\'existe plus.']))
        }
      }

      const body = el('div', { class: 'form-stack' }, [
        el('div', { class: 'form-row' }, [
          el('div', { class: 'form-field' }, [el('label', { class: 'field-label' }, ['Prénom']), prenom]),
          el('div', { class: 'form-field' }, [el('label', { class: 'field-label' }, ['Nom']), nom]),
        ]),
        classField,
        el('div', { class: 'form-field' }, [
          el('label', { class: 'field-label' }, ['Code personnel (4 chiffres)']),
          code,
          el('p', { class: 'field-hint' }, ['Choisis un code à 4 chiffres. Ton prof le verra dans son espace.']),
        ]),
        err,
      ])

      const api = openDialog({
        title,
        content: body,
        actions: [
          el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => { api.close('cancel'); finish(null) } }, ['Annuler']),
          el('button', { class: 'btn btn-primary', type: 'button', onClick: () => {
            if (!canPickClass) return
            const classId = select ? select.value : fixedClassId
            const res = addStudent(classId, { nom: nom.value, prenom: prenom.value, code: code.value })
            if (res.error) { err.textContent = res.error; return }
            sync.pushStudent(classId, res.student)
            finish({ ...res.student, classId })
            api.close('ok')
          } }, [submitLabel]),
        ],
        onClose: () => finish(null),
      })
    })
  }

  // ---------- Profil élève ----------
  function openStudentProfile(cls, student) {
    let api
    const switchBtn = el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => {
      api.close('switch')
      setStudentSession(null)
      setRole(null)
      setTeacherAuthed(false)
      openRoleGate()
    } }, ['Changer de compte'])
    api = openDialog({
      title: 'Mon profil',
      content: el('div', { class: 'profile-stack' }, [
        el('div', { class: 'profile-avatar' }, ['\u{1F393}']),
        el('div', { class: 'profile-name' }, [`${student.prenom} ${student.nom}`]),
        el('div', { class: 'profile-class' }, [cls ? cls.name : '']),
        el('div', { class: 'profile-code-label' }, ['Ton code personnel']),
        el('div', { class: 'profile-code' }, [student.code]),
        el('p', { class: 'field-hint' }, ['Garde ton code : ton prof peut te le demander pour te reconnaître.']),
        switchBtn,
      ]),
    })
  }

  // ---------- Inscription élève ----------
  async function ensureLocalClass(classId) {
    if (findClass(classId)) return
    createClass('Ma classe', classId)
    bus.emit('classes:changed', {})
    sync.getClassMeta(classId).then((meta) => {
      if (meta && meta.name) {
        renameClass(classId, meta.name)
        bus.emit('classes:changed', {})
      }
    })
  }

  async function openStudentRegistration({ classId } = {}) {
    if (classId) await ensureLocalClass(classId)
    const result = await studentFormDialog({
      fixedClassId: classId,
      title: 'Créer mon compte élève',
      submitLabel: 'Créer mon compte',
    })
    if (!result) return
    setRole('student')
    setStudentSession({ classId: result.classId, studentId: result.id })
    bus.emit('classes:changed', {})
    toast('Compte créé')
    openStudentProfile(findClass(result.classId), result)
  }

  function openStudentFlow({ classId } = {}) {
    if (!classId) {
      const session = getStudentSession()
      if (session) {
        const found = findSessionStudent()
        if (found) { openStudentProfile(found.cls, found.student); return }
        setStudentSession(null)
      }
    }
    openStudentRegistration({ classId })
  }

  // ---------- Espace prof ----------
  const remoteStudents = new Map()
  let subscriptions = []
  let offClassesChanged = null
  let offStatus = null

  function unsubAll() {
    subscriptions.forEach((un) => { try { un() } catch (e) { /* ignore */ } })
    subscriptions = []
    if (offClassesChanged) { offClassesChanged(); offClassesChanged = null }
    if (offStatus) { offStatus(); offStatus = null }
  }

  function subscribeRemote(classId) {
    const un = sync.subscribeStudents(classId, (map) => {
      remoteStudents.set(classId, map)
      bus.emit('classes:changed', {})
    })
    subscriptions.push(un)
  }

  function openTeacherDashboard() {
    if (dashboard) return
    const overlay = el('div', { class: 'teacher-dashboard' })
    dashboard = overlay
    const onClose = () => {
      if (!dashboard) return
      unsubAll()
      dashboard.classList.remove('open')
      setTimeout(() => {
        if (dashboard) { dashboard.remove(); dashboard = null }
      }, 250)
    }
    const render = () => {
      if (!dashboard) return
      clear(dashboard)
      const classes = loadClasses()
      const online = sync.online
      append(dashboard, [
        el('div', { class: 'td-head' }, [
          el('div', {}, [
            el('div', { class: 'td-title' }, ['Espace Prof']),
            el('div', { class: 'td-sub' }, ['Crée tes classes et suis les comptes de tes élèves.']),
          ]),
          el('div', { class: 'td-sync-status', title: 'Synchronisation entre appareils' }, [
            el('span', { class: `td-sync-dot ${online ? 'on' : ''}` }),
            online ? 'Synchro en ligne' : 'Hors ligne',
          ]),
          el('button', { class: 'icon-btn td-close', type: 'button', 'aria-label': 'Fermer', onClick: onClose }, ['\u2715']),
        ]),
        el('div', { class: 'td-body' }, [
          el('button', { class: 'btn btn-primary td-create', type: 'button', onClick: onCreateClass }, ['+ Créer une classe']),
          classes.length
            ? el('div', { class: 'td-classes' }, classes.map((cls) => classCard({ ...cls, students: mergeStudents(cls.students, remoteStudents.get(cls.id)) })))
            : el('div', { class: 'td-empty' }, ['Aucune classe pour le moment. Crée ta première classe pour générer un QR code.']),
        ]),
      ])
    }
    render()
    offClassesChanged = bus.on('classes:changed', render)
    offStatus = sync.onStatus(() => render())
    for (const cls of loadClasses()) subscribeRemote(cls.id)
    append(overlayRoot, overlay)
    requestAnimationFrame(() => overlay.classList.add('open'))
  }

  async function onCreateClass() {
    const name = await promptDialog({ title: 'Nouvelle classe', label: 'Nom de la classe', placeholder: 'Ex : 6\u00E8me B' })
    if (!name) return
    const res = createClass(name)
    if (res.error) { toast(res.error, { kind: 'warn' }); return }
    if (dashboard) subscribeRemote(res.class.id)
    sync.pushClassMeta(res.class.id, { name: res.class.name, createdAt: res.class.createdAt })
    bus.emit('classes:changed', {})
  }

  function classCard(cls) {
    const students = cls.students || []
    return el('div', { class: 'td-class' }, [
      el('div', { class: 'td-class-head' }, [
        el('div', { class: 'td-class-title' }, [
          el('div', { class: 'td-class-name' }, [cls.name]),
          el('div', { class: 'td-class-meta' }, [`${students.length} \u00E9l\u00E8ve${students.length > 1 ? 's' : ''}`]),
        ]),
        el('div', { class: 'td-class-actions' }, [
          el('button', { class: 'btn btn-glass sm', type: 'button', onClick: () => openQr(cls) }, ['QR code']),
          el('button', { class: 'btn btn-glass sm', type: 'button', onClick: () => addStudentTo(cls) }, ['+ \u00C9l\u00E8ve']),
          el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Actions', onClick: (e) => showMenu(e.currentTarget, classMenu(cls), { align: 'end' }) }, ['\u22EF']),
        ]),
      ]),
      el('div', { class: 'td-students' },
        students.length
          ? students.map((s) => studentRow(cls, s))
          : el('div', { class: 'td-students-empty' }, ['Aucun \u00E9l\u00E8ve inscrit pour le moment.'])),
    ])
  }

  function studentRow(cls, s) {
    return el('div', { class: 'td-student' }, [
      el('div', { class: 'td-student-name' }, [`${s.prenom} ${s.nom}`]),
      el('div', { class: 'td-student-code' }, [s.code]),
      el('button', { class: 'icon-btn danger', type: 'button', 'aria-label': 'Retirer', onClick: async () => {
        const ok = await confirmDialog({ title: 'Retirer l\u2019\u00E9l\u00E8ve', message: `Retirer ${s.prenom} ${s.nom} de la classe ?` })
        if (!ok) return
        removeStudent(cls.id, s.id)
        sync.removeStudent(cls.id, s.id)
        bus.emit('classes:changed', {})
      } }, ['\u2715']),
    ])
  }

  async function addStudentTo(cls) {
    const result = await studentFormDialog({ fixedClassId: cls.id, title: `Ajouter un \u00E9l\u00E8ve \u2014 ${cls.name}`, submitLabel: 'Ajouter l\u2019\u00E9l\u00E8ve' })
    if (!result) return
    bus.emit('classes:changed', {})
    toast('\u00C9l\u00E8ve ajout\u00E9')
  }

  function classMenu(cls) {
    return [
      { label: 'Renommer', icon: '\u270E\uFE0F', onClick: async () => {
        const name = await promptDialog({ title: 'Renommer la classe', label: 'Nom', value: cls.name })
        if (!name) return
        renameClass(cls.id, name)
        sync.pushClassMeta(cls.id, { name, createdAt: cls.createdAt })
        bus.emit('classes:changed', {})
      } },
      { separator: true },
      { label: 'Supprimer', icon: '\u{1F5D1}\uFE0F', danger: true, onClick: async () => {
        const ok = await confirmDialog({ title: 'Supprimer la classe', message: `Supprimer la classe \u00AB ${cls.name} \u00BB et tous ses \u00E9l\u00E8ves ?` })
        if (!ok) return
        deleteClass(cls.id)
        sync.removeClass(cls.id)
        bus.emit('classes:changed', {})
      } },
    ]
  }

  function openQr(cls) {
    const link = classLink(cls.id)
    const linkInput = el('input', { class: 'field-input qr-link', readonly: '', value: link })
    const copyBtn = el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => {
      linkInput.select()
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => toast('Lien copi\u00E9')).catch(() => {})
      }
    } }, ['Copier'])
    const box = el('div', { class: 'qr-box', html: qrSvg(link) })
    const content = el('div', { class: 'form-stack' }, [
      box,
      el('p', { class: 'field-hint' }, ['L\u2019\u00E9l\u00E8ve scanne ce code avec l\u2019appareil photo de son t\u00E9l\u00E9phone, puis cr\u00E9e son compte. S\u2019il est connect\u00E9 \u00E0 Internet, son compte appara\u00EEt automatiquement dans ton espace prof.']),
      el('div', { class: 'qr-link-row' }, [linkInput, copyBtn]),
    ])
    openDialog({ title: `QR code \u2014 ${cls.name}`, content })
  }

  // ---------- Connexion prof ----------
  function openTeacherLogin() {
    if (isTeacherAuthed()) { openTeacherDashboard(); return }
    const code = codeInput()
    const err = el('div', { class: 'form-error' })
    let api
    const ok = () => {
      if (code.value === TEACHER_CODE) {
        setTeacherAuthed(true)
        setRole('teacher')
        setStudentSession(null)
        api.close('ok')
        openTeacherDashboard()
      } else {
        err.textContent = 'Code incorrect'
      }
    }
    code.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') ok()
    })
    const body = el('div', { class: 'form-stack' }, [
      el('p', { class: 'field-hint' }, ['Saisis le code prof pour acc\u00E9der \u00E0 ton espace.']),
      el('div', { class: 'form-field' }, [el('label', { class: 'field-label' }, ['Code prof']), code]),
      err,
    ])
    api = openDialog({
      title: 'Espace Prof',
      content: body,
      actions: [
        el('button', { class: 'btn btn-ghost', type: 'button', onClick: () => api.close('cancel') }, ['Annuler']),
        el('button', { class: 'btn btn-primary', type: 'button', onClick: ok }, ['Se connecter']),
      ],
    })
  }

  // ---------- Popup d'accueil ----------
  function openRoleGate() {
    const isTeacher = isTeacherAuthed()
    const found = findSessionStudent()
    let api

    const roleBtn = (icon, title, sub, onClick) => el('button', {
      class: 'role-btn',
      type: 'button',
      onClick: () => { api.close(); onClick() },
    }, [
      el('span', { class: 'role-btn-icon' }, [icon]),
      el('span', { class: 'role-btn-title' }, [title]),
      el('span', { class: 'role-btn-sub' }, [sub]),
    ])

    api = openDialog({
      title: 'Bienvenue sur GEO CARTE',
      content: el('div', { class: 'role-pick' }, [
        el('p', { class: 'role-intro' }, ['Qui es-tu ?']),
        roleBtn('\u{1F469}\u200D\u{1F4BB}', 'Prof / Enseignant', isTeacher ? 'Continuer en tant que prof' : 'Cr\u00E9e tes classes et suis tes \u00E9l\u00E8ves', openTeacherLogin),
        roleBtn('\u{1F393}', '\u00C9l\u00E8ve', found ? `Continuer en tant que ${found.student.prenom}` : 'Cr\u00E9e ton compte \u00E9l\u00E8ve', () => openStudentFlow()),
      ]),
    })
  }

  // ---------- À l'arrivée ----------
  function onArrival() {
    const fromUrl = classFromUrl()
    if (fromUrl) { openStudentFlow({ classId: fromUrl }); return }
    const role = getRole()
    if (role === 'student' && getStudentSession()) return
    openRoleGate()
  }

  return { onArrival, openRoleGate, openTeacherDashboard }
}
