import { describe, it, expect } from 'vitest'
import { sync } from '../src/class/SyncService.js'
import { mergeStudents } from '../src/class/ClassMerge.js'

describe('crypto de classe', () => {
  it('chiffre et déchiffre une fiche élève', async () => {
    const fiche = { nom: 'Durand', prenom: 'Lou', code: '1234', createdAt: 123 }
    const blob = await sync._encrypt('cls_test_a', fiche)
    expect(blob.iv).toBeTypeOf('string')
    expect(blob.ct).toBeTypeOf('string')
    expect(JSON.stringify(blob)).not.toContain('Durand')
    const back = await sync._decrypt('cls_test_a', blob)
    expect(back).toEqual(fiche)
  })

  it('isole les classes : une autre classe ne peut pas lire', async () => {
    const fiche = { nom: 'X', prenom: 'Y', code: '0000', createdAt: 1 }
    const blob = await sync._encrypt('cls_test_alpha', fiche)
    const back = await sync._decrypt('cls_test_beta', blob)
    expect(back).toBeNull()
  })

  it('produit une clé stable entre deux sessions', async () => {
    const a = await sync._encrypt('cls_test_stable', { v: 42 })
    const b = await sync._decrypt('cls_test_stable', a)
    expect(b).toEqual({ v: 42 })
  })
})

describe('mergeStudents', () => {
  it('garde le local et ajoute le distant manquant', () => {
    const local = [{ id: 'st_1', nom: 'A', createdAt: 1 }]
    const remote = new Map([
      ['st_1', { id: 'st_1', nom: 'A', createdAt: 1 }],
      ['st_2', { id: 'st_2', nom: 'B', createdAt: 2 }],
    ])
    const out = mergeStudents(local, remote)
    expect(out).toHaveLength(2)
    expect(out.map((s) => s.id)).toEqual(['st_1', 'st_2'])
  })

  it('tri par date de création', () => {
    const remote = new Map([
      ['st_3', { id: 'st_3', createdAt: 3 }],
      ['st_1', { id: 'st_1', createdAt: 1 }],
    ])
    const out = mergeStudents([], remote)
    expect(out.map((s) => s.id)).toEqual(['st_1', 'st_3'])
  })

  it('gère remote undefined ou vide', () => {
    expect(mergeStudents([{ id: 'st_1' }]).map((s) => s.id)).toEqual(['st_1'])
    expect(mergeStudents([], new Map())).toEqual([])
  })
})
