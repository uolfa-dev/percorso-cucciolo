import { beforeEach, describe, expect, it } from 'vitest'
import { pickLanguage, STORAGE_KEY, useAppStore } from './useAppStore.ts'

const store = () => useAppStore.getState()

beforeEach(() => {
  store().resetData()
  store().setLanguage('it')
})

describe('useAppStore', () => {
  it('una sessione su una lezione mai iniziata la porta in corso', () => {
    store().addEntry({ date: '2026-11-23', lessonId: 'tappetino', minutes: 5, notes: '' })
    expect(store().progress.tappetino).toEqual({ status: 'in-progress', checkedSteps: [] })
    expect(store().diary).toHaveLength(1)
    expect(store().diary[0]).toMatchObject({ date: '2026-11-23', lessonId: 'tappetino', minutes: 5 })
    expect(store().diary[0].id).not.toBe('')
  })

  it('una sessione non cambia lo stato di una lezione già acquisita e non tocca le voci libere', () => {
    store().setStatus('tappetino', 'mastered')
    store().addEntry({ date: '2026-11-23', lessonId: 'tappetino', notes: '' })
    store().addEntry({ date: '2026-11-23', notes: 'Passeggiata tranquilla' })
    expect(store().progress).toEqual({ tappetino: { status: 'mastered', checkedSteps: [] } })
  })

  it('spunta e toglie la spunta ai passi senza perdere lo stato', () => {
    store().toggleStep('tappetino', 2)
    store().toggleStep('tappetino', 0)
    expect(store().progress.tappetino).toEqual({ status: 'todo', checkedSteps: [0, 2] })
    store().setStatus('tappetino', 'in-progress')
    store().toggleStep('tappetino', 2)
    expect(store().progress.tappetino).toEqual({ status: 'in-progress', checkedSteps: [0] })
  })

  it('modifica ed elimina le voci del diario', () => {
    store().addEntry({ date: '2026-11-22', notes: 'prima' })
    store().addEntry({ date: '2026-11-23', notes: 'seconda' })
    const [first, second] = store().diary
    store().updateEntry(first.id, { date: '2026-11-21', lessonId: 'richiamo-base', rating: 3, notes: 'modificata' })
    expect(store().diary[0]).toEqual({
      id: first.id,
      createdAt: first.createdAt,
      date: '2026-11-21',
      lessonId: 'richiamo-base',
      rating: 3,
      notes: 'modificata',
    })
    expect(store().progress['richiamo-base']?.status).toBe('in-progress')
    store().deleteEntry(first.id)
    expect(store().diary).toEqual([second])
  })

  it('salva in localStorage solo i dati e la lingua, con il numero di versione', () => {
    store().setDogName('Kiko')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      state: { progress: {}, diary: [], settings: { dogName: 'Kiko' }, language: 'it' },
      version: 2,
    })
  })

  it('i dati salvati quando l\'app era solo in italiano restano in italiano', async () => {
    store().setLanguage('en')
    const saved = { progress: {}, diary: [], settings: { dogName: 'Kiko' } }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: saved, version: 1 }))
    await useAppStore.persist.rehydrate()
    expect(store()).toMatchObject({ ...saved, language: 'it' })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({ state: { ...saved, language: 'it' }, version: 2 })
  })

  it('al riavvio ritrova la lingua scelta', async () => {
    const saved = { progress: {}, diary: [], settings: { dogName: '' }, language: 'en' }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: saved, version: 2 }))
    await useAppStore.persist.rehydrate()
    expect(store().language).toBe('en')
  })

  it('sostituisce e azzera tutti i dati, senza toccare la lingua', () => {
    store().setLanguage('en')
    store().replaceData({
      progress: { tappetino: { status: 'known', checkedSteps: [1] } },
      diary: [{ id: 'x', date: '2026-11-01', notes: 'importata', createdAt: '2026-11-01T10:00:00.000Z' }],
      settings: { dogName: 'Halo' },
    })
    expect(store().settings.dogName).toBe('Halo')
    expect(store().diary).toHaveLength(1)
    expect(store().language).toBe('en')
    store().resetData()
    expect(store()).toMatchObject({ progress: {}, diary: [], settings: { dogName: '' }, language: 'en' })
  })
})

describe('pickLanguage', () => {
  it.each([
    [['it-IT', 'en-US'], 'it'],
    [['en-GB', 'it'], 'en'],
    [['de-DE', 'IT-ch', 'en'], 'it'],
    [['fr-FR', 'de'], 'en'],
    [[], 'en'],
  ])('tra le lingue del browser %j sceglie %s', (preferred, expected) => {
    expect(pickLanguage(preferred)).toBe(expected)
  })
})
