import { describe, it, expect, beforeEach } from 'vitest'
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
} from '../src/class/ClassService.js'

beforeEach(() => {
  localStorage.clear()
})

describe('ClassService — classes', () => {
  it('crée une classe avec un id et liste vide', () => {
    const { class: cls, error } = createClass('6ème B')
    expect(error).toBeUndefined()
    expect(cls.name).toBe('6ème B')
    expect(cls.students).toEqual([])
    expect(findClass(cls.id).id).toBe(cls.id)
  })

  it('refuse un nom vide', () => {
    expect(createClass('   ').error).toMatch(/nom/i)
  })

  it('crée une classe avec un id imposé (miroir local côté élève)', () => {
    const { class: cls } = createClass('6ème A', 'cls_miroir_1')
    expect(cls.id).toBe('cls_miroir_1')
    expect(findClass('cls_miroir_1').name).toBe('6ème A')
    const { class: autre } = createClass('6ème B')
    expect(autre.id).not.toBe('cls_miroir_1')
  })

  it('renomme et supprime une classe', () => {
    const { class: cls } = createClass('A')
    renameClass(cls.id, 'B')
    expect(findClass(cls.id).name).toBe('B')
    deleteClass(cls.id)
    expect(findClass(cls.id)).toBeNull()
    expect(loadClasses()).toEqual([])
  })
})

describe('ClassService — élèves', () => {
  it('ajoute un élève avec nom, prénom et code 4 chiffres', () => {
    const { class: cls } = createClass('6ème A')
    const { student, error } = addStudent(cls.id, { nom: 'Martin', prenom: 'Lucas', code: '1234' })
    expect(error).toBeUndefined()
    expect(student.code).toBe('1234')
    expect(findClass(cls.id).students).toHaveLength(1)
  })

  it('refuse un nom ou prénom manquant', () => {
    const { class: cls } = createClass('A')
    expect(addStudent(cls.id, { nom: '', prenom: 'Lucas', code: '1234' }).error).toMatch(/nom/i)
    expect(addStudent(cls.id, { nom: 'Martin', prenom: ' ', code: '1234' }).error).toMatch(/nom/i)
  })

  it('refuse un code qui n’est pas 4 chiffres', () => {
    const { class: cls } = createClass('A')
    expect(addStudent(cls.id, { nom: 'M', prenom: 'L', code: '12' }).error).toMatch(/4 chiffres/)
    expect(addStudent(cls.id, { nom: 'M', prenom: 'L', code: '12345' }).error).toMatch(/4 chiffres/)
    expect(addStudent(cls.id, { nom: 'M', prenom: 'L', code: 'abcd' }).error).toMatch(/4 chiffres/)
  })

  it('refuse un code dupliqué dans la même classe', () => {
    const { class: cls } = createClass('A')
    addStudent(cls.id, { nom: 'Martin', prenom: 'Lucas', code: '1234' })
    expect(addStudent(cls.id, { nom: 'Durand', prenom: 'Emma', code: '1234' }).error).toMatch(/déjà/i)
  })

  it('retire un élève', () => {
    const { class: cls } = createClass('A')
    const { student } = addStudent(cls.id, { nom: 'Martin', prenom: 'Lucas', code: '1234' })
    removeStudent(cls.id, student.id)
    expect(findClass(cls.id).students).toHaveLength(0)
  })
})

describe('ClassService — sessions', () => {
  it('gère le rôle et la session élève', () => {
    expect(getRole()).toBeNull()
    setRole('teacher')
    expect(getRole()).toBe('teacher')
    setRole(null)
    expect(getRole()).toBeNull()

    setTeacherAuthed(true)
    expect(isTeacherAuthed()).toBe(true)
    setTeacherAuthed(false)
    expect(isTeacherAuthed()).toBe(false)

    setStudentSession({ classId: 'cls_1', studentId: 'st_1' })
    expect(getStudentSession()).toEqual({ classId: 'cls_1', studentId: 'st_1' })
    setStudentSession(null)
    expect(getStudentSession()).toBeNull()
  })

  it('le code prof est 0212', () => {
    expect(TEACHER_CODE).toBe('0212')
  })
})

describe('ClassService — liens', () => {
  it('classLink ajoute ?classe= au chemin actuel', () => {
    expect(classLink('cls_42')).toContain('classe=cls_42')
    expect(classLink('cls_42').split(/[?#]/)[0]).toBe('https://example.com/geo-carte/')
  })

  it('classFromUrl lit le paramètre classe', () => {
    window.location.search = '?classe=cls_42'
    expect(classFromUrl()).toBe('cls_42')
    window.location.search = ''
    expect(classFromUrl()).toBeNull()
  })
})
