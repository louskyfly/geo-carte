// Test bout-en-bout de la synchro cross-appareils (prof ↔ élève) via le relais Gun local.
// Usage : npm run build, puis node e2e-sync.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
import { createRelayServer } from './server/relay.mjs'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 4175
const DATA = fileURLToPath(new URL('./server/data/e2e-relay', import.meta.url))
const base = `http://localhost:${PORT}/`

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitFor(page, fn, timeout = 30000, step = 600) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) {
    try {
      if (await fn(page)) return true
    } catch (e) { /* ignore */ }
    await sleep(step)
  }
  return false
}

async function clickText(page, selector, text) {
  await page.evaluate((sel, txt) => {
    const b = [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(txt))
    if (b) b.click()
  }, selector, text)
}

async function main() {
  if (fs.existsSync(DATA)) fs.rmSync(DATA, { force: true, recursive: true })
  const server = createRelayServer({ gunFile: DATA })
  await new Promise((r) => server.listen(PORT, r))
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-gpu'] })
  try {
    const ctxTeacher = await browser.createBrowserContext()
    const teacher = await ctxTeacher.newPage()
    teacher.on('pageerror', (e) => console.log('[teacher:pageerror]', e.message))
    await teacher.goto(base, { waitUntil: 'domcontentloaded', timeout: 30000 })

    const gate = await waitFor(teacher, () => teacher.$$('.role-btn').then((l) => l.length >= 2), 20000)
    console.log('role gate:', gate)
    if (!gate) throw new Error('Pop-up d\u2019accueil introuvable')
    await teacher.evaluate(() => { document.querySelectorAll('.role-btn')[0].click() })
    await waitFor(teacher, () => teacher.$$('.dialog-card .code-input').then((l) => l.length >= 1), 10000)
    await teacher.type('.dialog-card .code-input', '0212')
    await clickText(teacher, '.dialog-card button', 'Se connecter')
    await waitFor(teacher, () => teacher.$('.td-create') !== null, 15000)
    console.log('dashboard prof ouvert')

    await teacher.evaluate(() => document.querySelector('.td-create').click())
    await waitFor(teacher, () => teacher.$$('.dialog-card input.field-input').then((l) => l.length >= 1), 10000)
    await teacher.type('.dialog-card input.field-input', '6eA')
    await clickText(teacher, '.dialog-card button', 'OK')
    await waitFor(teacher, () => teacher.$$('.td-class-name').then((l) => l.length >= 1), 10000)
    const classId = await teacher.evaluate(() => JSON.parse(localStorage.getItem('gc_classes'))[0].id)
    console.log('classe créée:', classId)

    const online = await waitFor(
      teacher,
      () => teacher.evaluate(() => document.querySelector('.td-sync-status') && document.querySelector('.td-sync-status').textContent.includes('Synchro en ligne')),
      60000,
    )
    console.log('synchro en ligne (prof):', online)
    if (!online) throw new Error('La synchro prof ne passe pas en ligne')

    const ctxStudent = await browser.createBrowserContext()
    const student = await ctxStudent.newPage()
    student.on('pageerror', (e) => console.log('[student:pageerror]', e.message))
    await student.goto(base + '?classe=' + classId, { waitUntil: 'domcontentloaded', timeout: 30000 })

    const form = await waitFor(student, () => student.$$('input[placeholder="Prénom"]').then((l) => l.length >= 1), 20000)
    console.log('formulaire élève:', form)
    if (!form) throw new Error('Formulaire d\u2019inscription élève introuvable')
    await student.type('input[placeholder="Prénom"]', 'Lou')
    await student.type('input[placeholder="Nom"]', 'Durand')
    await student.type('.dialog-card .code-input', '1234')
    await clickText(student, '.dialog-card button', 'Créer mon compte')
    await waitFor(student, () => student.$$('.profile-name').then((l) => l.length >= 1), 15000)
    console.log('profil élève créé:', await student.evaluate(() => document.querySelector('.profile-name').textContent))

    const mirrorName = await student.evaluate(() => JSON.parse(localStorage.getItem('gc_classes'))[0].name)
    console.log('nom miroir côté élève:', mirrorName)
    const mirrorSynced = await waitFor(
      student,
      () => student.evaluate(() => { const c = JSON.parse(localStorage.getItem('gc_classes'))[0]; return c.name === '6eA' }),
      12000,
    )
    if (!mirrorSynced) console.log('WARN: le nom miroir n\u2019a pas fini de se synchroniser')

    const seen = await waitFor(
      teacher,
      () => teacher.evaluate(() => [...document.querySelectorAll('.td-student-name')].some((n) => n.textContent.includes('Lou'))),
      90000,
    )
    console.log('élève visible chez le prof:', seen)
    if (!seen) throw new Error('L\u2019élève n\u2019apparaît pas dans le tableau de bord prof')

    const code = await teacher.evaluate(() => {
      const row = [...document.querySelectorAll('.td-student')].find((r) => r.textContent.includes('Lou'))
      return row ? row.querySelector('.td-student-code').textContent : null
    })
    console.log('code vu par le prof:', code)
    if (code !== '1234') throw new Error('Code élève incorrect chez le prof: ' + code)

    console.log('E2E OK : synchro prof ↔ élève validée')
    process.exit(0)
  } finally {
    await browser.close().catch(() => {})
    server.close()
  }
}

main().catch((e) => {
  console.error('E2E FAIL', e.message)
  process.exit(1)
})
