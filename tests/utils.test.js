import { describe, it, expect, vi } from 'vitest'
import { hexToRgba, rgbaToHex, withAlpha, isDarkColor, paletteColor } from '../src/utils/color.js'
import { formatKm, formatRelative, formatDate } from '../src/utils/format.js'
import { uid, now, clone } from '../src/utils/id.js'
import { debounce, throttle } from '../src/utils/debounce.js'

describe('Couleurs', () => {
  it('convertit hex → rgba et rgba → hex', () => {
    expect(hexToRgba('#ff0000', 0.5)).toBe('rgba(255,0,0,0.5)')
    expect(hexToRgba('#f00')).toBe('rgba(255,0,0,1)')
    expect(rgbaToHex('rgba(255, 0, 0, 0.5)')).toBe('#ff0000')
  })

  it('modifie l’alpha d’une couleur rgba', () => {
    expect(withAlpha('rgba(0,0,0,0.5)', 1)).toBe('rgba(0,0,0,1)')
  })

  it('détecte les couleurs sombres et gère les valeurs invalides', () => {
    expect(isDarkColor('#000000')).toBe(true)
    expect(isDarkColor('#ffffff')).toBe(false)
    expect(hexToRgba('pas-une-couleur', 1)).toBe('rgba(0,0,0,1)')
  })

  it('fournit une palette de couleurs cyclique', () => {
    expect(paletteColor(0)).toBe(paletteColor(10))
    expect(paletteColor(0)).not.toBe(paletteColor(1))
  })
})

describe('Formats', () => {
  it('formate les distances en mètres et kilomètres', () => {
    expect(formatKm(850)).toBe('850 m')
    expect(formatKm(1500)).toBe('1,5 km')
    expect(formatKm(1234567)).toContain('1\u202f234,6 km')
    expect(formatKm(NaN)).toBe('')
  })

  it('formate l’ancienneté relative', () => {
    expect(formatRelative(Date.now() - 10000)).toContain('10 s')
    expect(formatRelative(Date.now() - 3600000)).toContain('1 h')
    expect(formatRelative(Date.now() - 86400000 * 3)).toContain('3 j')
    expect(formatRelative(0)).toBe('')
  })

  it('formate une date en français', () => {
    const d = formatDate(new Date(2026, 4, 15, 9, 5).getTime())
    expect(d).toBe('15/05/2026 à 09:05')
    expect(formatDate(0)).toBe('')
  })
})

describe('Identifiants et clonage', () => {
  it('génère des identifiants uniques préfixés', () => {
    const a = uid('fig_')
    const b = uid('fig_')
    expect(a).toMatch(/^fig_/)
    expect(b).toMatch(/^fig_/)
    expect(a).not.toBe(b)
  })

  it('clone en profondeur sans référence partagée', () => {
    const obj = { a: { b: [1, 2] } }
    const c = clone(obj)
    c.a.b.push(3)
    expect(obj.a.b).toHaveLength(2)
  })

  it('renvoie un horodatage numérique', () => {
    expect(typeof now()).toBe('number')
  })
})

describe('Debounce et throttle', () => {
  it('exécute la fonction après le délai, une seule fois', () => {
    vi.useFakeTimers()
    const fn = vi.fn()
    const d = debounce(fn, 100)
    d()
    d()
    d()
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(150)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('limite l’exécution d’une fonction dans le temps', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const fn = vi.fn()
    const t = throttle(fn, 100)
    t()
    t()
    t()
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })
})
