import { el, append, clear } from '../ui/dom.js'
import { getMaps, deleteMap, duplicateMap } from '../storage/StorageService.js'
import { confirmDialog, promptDialog, toast } from '../ui/dialog.js'
import { showMenu } from '../ui/menu.js'
import { formatDate, formatRelative } from '../utils/format.js'
import { exportGeoCarte } from '../services/ExportService.js'
import { isTeacherAuthed, getStudentSession, findClass } from '../class/ClassService.js'

function roleLabel() {
  if (isTeacherAuthed()) return '\u{1F469}\u200D\u{1F4BB} Espace Prof'
  const session = getStudentSession()
  if (session) {
    const cls = findClass(session.classId)
    const st = cls && cls.students.find((s) => s.id === session.studentId)
    if (st) return `\u{1F393} ${st.prenom} ${st.nom}`
  }
  return '\u{1F464} Connexion'
}

export function HomeView(host, actions) {
  const root = el('div', { class: 'home-view' })

  const hero = el('div', { class: 'home-hero' }, [
    el('div', { class: 'home-logo' }, [el('span', { class: 'home-logo-mark' }, ['\u{1F5FA}\uFE0F'])]),
    el('h1', { class: 'home-title' }, ['GEO CARTE']),
    el('p', { class: 'home-tagline' }, ['Créer des cartes. Comprendre les territoires.']),
  ])

  const roleChip = el('button', {
    class: 'home-role-chip',
    type: 'button',
    title: 'Profil',
    onClick: () => actions.onProfile(),
  }, [roleLabel()])

  const actionsRow = el('div', { class: 'home-actions' }, [
    el('button', { class: 'btn btn-primary big', type: 'button', onClick: () => actions.onNewMap() }, ['+ Nouvelle carte']),
    el('button', { class: 'btn btn-glass big', type: 'button', onClick: () => scrollToMaps() }, ['Mes cartes']),
    el('button', { class: 'btn btn-glass big', type: 'button', onClick: () => actions.onTemplates() }, ['Modèles']),
    el('button', { class: 'btn btn-glass big', type: 'button', onClick: () => actions.onImportFile() }, ['Importer']),
  ])

  const offline = el('p', { class: 'home-offline' }, ['\u{1F512} Fonctionne entièrement hors ligne'])

  const mapsSection = el('section', { class: 'maps-section' })
  const mapsTitle = el('div', { class: 'maps-title' }, [
    el('h2', { class: 'maps-heading' }, ['Mes cartes']),
  ])
  const mapsGrid = el('div', { class: 'maps-grid' })
  append(mapsSection, [mapsTitle, mapsGrid])

  append(root, [hero, roleChip, actionsRow, offline, mapsSection])
  host.appendChild(root)

  actions.refreshRole = () => {
    roleChip.textContent = roleLabel()
  }

  function scrollToMaps() {
    mapsSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function renderMaps() {
    clear(mapsGrid)
    const maps = await getMaps()
    if (!maps.length) {
      append(mapsGrid, el('div', { class: 'maps-empty' }, [
        el('p', {}, ['Aucune carte pour le moment']),
        el('button', { class: 'btn btn-primary', type: 'button', onClick: () => actions.onNewMap() }, ['Créer ta première carte']),
      ]))
      return
    }
    for (const map of maps) {
      mapsGrid.appendChild(mapCard(map))
    }
  }

  function mapCard(map) {
    const card = el('article', { class: 'map-card' })
    const thumb = el('div', { class: 'map-card-thumb' })
    if (map.thumbnail) {
      append(thumb, el('img', { class: 'map-card-img', src: map.thumbnail, alt: `Aperçu de ${map.name}`, loading: 'lazy' }))
    } else {
      append(thumb, el('div', { class: 'map-card-ph' }, ['\u{1F5FA}\uFE0F']))
    }
    const layerCount = (map.layers || []).length
    const figCount = (map.layers || []).reduce((n, l) => n + (l.figures || []).length, 0)

    const moreBtn = el('button', { class: 'map-card-more', type: 'button', 'aria-label': 'Actions', onClick: (e) => {
      showMenu(e.currentTarget, cardMenu(map), { align: 'end' })
    } }, ['\u22EF'])

    const info = el('div', { class: 'map-card-info' }, [
      el('div', { class: 'map-card-title-row' }, [
        el('h3', { class: 'map-card-name' }, [map.name]),
        moreBtn,
      ]),
      el('p', { class: 'map-card-meta' }, [`${layerCount} calque${layerCount > 1 ? 's' : ''} \u00B7 ${figCount} figure${figCount > 1 ? 's' : ''}`]),
      el('p', { class: 'map-card-meta' }, [formatRelative(map.updatedAt), ' \u00B7 ', formatDate(map.createdAt)]),
    ])

    append(card, [thumb, info])
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return
      actions.onOpenMap(map)
    })
    return card
  }

  function cardMenu(map) {
    return [
      { label: 'Ouvrir', icon: '\u{1F5C2}', onClick: () => actions.onOpenMap(map) },
      { label: 'Renommer', icon: '\u270E', onClick: async () => {
        const name = await promptDialog({ title: 'Renommer la carte', label: 'Nom', value: map.name })
        if (!name) return
        map.name = name
        map.updatedAt = Date.now()
        const { saveMap } = await import('../storage/StorageService.js')
        await saveMap(map)
        renderMaps()
      } },
      { label: 'Dupliquer', icon: '\u{1F4C4}', onClick: async () => {
        const copy = await duplicateMap(map)
        toast('Carte dupliquée')
        renderMaps()
        void copy
      } },
      { label: 'Exporter', icon: '\u{1F5BC}\uFE0F', onClick: () => exportGeoCarte(map) },
      { separator: true },
      { label: 'Supprimer', icon: '\u{1F5D1}', danger: true, onClick: async () => {
        const ok = await confirmDialog({ title: 'Supprimer la carte', message: `Supprimer définitivement « ${map.name} » ?` })
        if (!ok) return
        await deleteMap(map.id)
        toast('Carte supprimée')
        renderMaps()
      } },
    ]
  }

  const off = null

  renderMaps()

  return {
    el: root,
    refresh: renderMaps,
    destroy() {
      void off
      root.remove()
    },
  }
}
