import { describe, expect, it } from 'vitest'
import type { Lesson, Stage, Video } from '../../src/content/schema.ts'
import { checkContent, type RawContent } from './content-checks.ts'
import { computeCoverage } from './coverage.ts'

const V1 = 'aaaaaaaaaa1'
const V2 = 'aaaaaaaaaa2'
const SHORT = 'ssssssssss1'

const both = (text: string) => ({ it: text, en: text })

function video(id: string, extra: Partial<Video> = {}): Video {
  return { id, title: `Video ${id}`, publishedAt: null, durationSec: 300, kind: 'tutorial', playlists: [], hasTranscript: false, ...extra }
}

function lesson(id: string, extra: Partial<Lesson> = {}): Lesson {
  return {
    id,
    moduleId: 'calma',
    title: both('Titolo'),
    summary: both('Riassunto'),
    goal: both('Obiettivo'),
    prerequisites: [],
    equipment: [],
    sessionMinutes: 5,
    steps: [{ text: both('uno') }, { text: both('due') }, { text: both('tre'), videoId: V1, startSec: 10 }],
    criteria: both('Criterio'),
    mistakes: [],
    videos: [{ videoId: V1 }],
    ...extra,
  }
}

function stage(id: string, kind: Stage['kind'], lessonIds: string[]): Stage {
  return { id, title: both(id), description: both('Tappa'), kind, lessonIds }
}

function raw(lessons: Lesson[], extra: Partial<RawContent> = {}): RawContent {
  return {
    videos: [video(V1), video(V2), video(SHORT, { kind: 'short', durationSec: null })],
    modules: [{ id: 'calma', title: both('Calma'), description: both('Descrizione'), order: 1 }],
    path: { stages: [stage('uno', 'core', lessons.map((l) => l.id)), stage('extra', 'extra', [])] },
    assignments: {},
    lessonFiles: lessons.map((l) => ({ file: `${l.moduleId}/${l.id}.json`, json: l })),
    ...extra,
  }
}

function errorsOf(content: RawContent): string {
  return checkContent(content).errors.join('\n')
}

describe('checkContent', () => {
  it('accetta contenuti coerenti', () => {
    const result = checkContent(raw([lesson('a'), lesson('b', { prerequisites: ['a'] })]))
    expect(result.errors).toEqual([])
    expect(result.content?.lessons).toHaveLength(2)
  })

  it('segnala gli errori di schema della singola lezione', () => {
    expect(errorsOf(raw([lesson('a', { steps: [{ text: both('solo uno') }] })]))).toContain('lessons/calma/a.json')
    const stepWithoutVideo = [{ text: both('uno') }, { text: both('due') }, { text: both('tre'), startSec: 5 }]
    expect(errorsOf(raw([lesson('a', { steps: stepWithoutVideo })]))).toContain('startSec richiede videoId')
    const withTypo = { ...lesson('a'), prerequisite: [] }
    expect(errorsOf(raw([lesson('a')], { lessonFiles: [{ file: 'calma/a.json', json: withTypo }] }))).toContain('prerequisite')
  })

  it('richiede ogni testo nelle due lingue: lezioni, moduli e tappe', () => {
    const onlyItalian = { ...lesson('a'), criteria: { it: 'Criterio' } }
    expect(errorsOf(raw([lesson('a')], { lessonFiles: [{ file: 'calma/a.json', json: onlyItalian }] }))).toContain('criteria.en')
    const modules = [{ id: 'calma', title: 'Calma', description: both('Descrizione'), order: 1 }]
    expect(errorsOf(raw([lesson('a')], { modules }))).toContain('modules.json')
    const stages = [{ ...stage('uno', 'core', ['a']), description: { it: 'Tappa', en: '' } }]
    expect(errorsOf(raw([lesson('a')], { path: { stages } }))).toContain('stages[0].description.en')
  })

  it('richiede che il file si chiami come la lezione e stia nella cartella del modulo', () => {
    const content = raw([lesson('a')], { lessonFiles: [{ file: 'trick/altro.json', json: lesson('a') }] })
    expect(errorsOf(content)).toContain('deve essere calma/a.json')
  })

  it('segnala id duplicati e moduli inesistenti', () => {
    expect(errorsOf(raw([lesson('a'), lesson('a')]))).toContain('id duplicato a')
    expect(errorsOf(raw([lesson('a', { moduleId: 'ignoto' })]))).toContain('modulo inesistente ignoto')
  })

  it('richiede ogni lezione in una sola tappa', () => {
    const none = raw([lesson('a')])
    none.path = { stages: [stage('uno', 'core', [])] }
    expect(errorsOf(none)).toContain('una sola tappa di path.json (trovate: 0)')

    const twice = raw([lesson('a')])
    twice.path = { stages: [stage('uno', 'core', ['a']), stage('due', 'extra', ['a', 'fantasma'])] }
    expect(errorsOf(twice)).toContain('una sola tappa di path.json (trovate: 2)')
    expect(errorsOf(twice)).toContain('lezione inesistente fantasma')
  })

  it('controlla i prerequisiti: esistenza, cicli, core che dipende da extra', () => {
    expect(errorsOf(raw([lesson('a', { prerequisites: ['ignota'] })]))).toContain('prerequisito non valido ignota')
    expect(errorsOf(raw([lesson('a', { prerequisites: ['b'] }), lesson('b', { prerequisites: ['a'] })]))).toContain(
      'ciclo nei prerequisiti: a -> b -> a',
    )

    const coreNeedsExtra = raw([lesson('a', { prerequisites: ['b'] }), lesson('b')])
    coreNeedsExtra.path = { stages: [stage('uno', 'core', ['a']), stage('due', 'extra', ['b'])] }
    expect(errorsOf(coreNeedsExtra)).toContain('prerequisito fuori dal percorso core (b)')
  })

  it('controlla i riferimenti ai video', () => {
    expect(errorsOf(raw([lesson('a', { videos: [{ videoId: 'zzzzzzzzzz9' }] })]))).toContain('zzzzzzzzzz9 non è un tutorial')
    expect(errorsOf(raw([lesson('a', { videos: [{ videoId: V1 }, { videoId: SHORT }] })]))).toContain(`${SHORT} non è un tutorial`)
    expect(errorsOf(raw([lesson('a', { videos: [{ videoId: V1, startSec: 300 }] })]))).toContain('startSec 300 oltre la durata')
    expect(errorsOf(raw([lesson('a', { videos: [{ videoId: V2 }] })]))).toContain(`un passo cita ${V1}, assente da videos`)
    expect(errorsOf(raw([lesson('a', { videos: [{ videoId: V1 }, { videoId: V1 }] })]))).toContain('video ripetuto')
  })

  it('controlla le assegnazioni', () => {
    const content = raw([lesson('a')], {
      assignments: { [V1]: { exclude: 'vlog' }, [V2]: { module: 'ignoto' }, [SHORT]: { module: 'calma' } },
    })
    const errors = errorsOf(content)
    expect(errors).toContain(`${V1} è escluso ma citato da una lezione`)
    expect(errors).toContain(`${V2} assegnato al modulo inesistente ignoto`)
    expect(errors).toContain(`${SHORT} non è un tutorial del catalogo`)
  })

  it('con le trascrizioni locali accetta solo minutaggi che sono marcatori, oppure 0', () => {
    const markers = new Map([[V1, new Set([10, 95])]])
    const withStart = (startSec: number) => raw([lesson('a', { videos: [{ videoId: V1, startSec }] })], { markers })
    expect(errorsOf(withStart(95))).toBe('')
    expect(errorsOf(withStart(0))).toBe('')
    expect(errorsOf(withStart(96))).toContain(`startSec 96 non è un marcatore [mm:ss] della trascrizione di ${V1}`)

    const noTranscript = raw([lesson('a', { videos: [{ videoId: V1 }, { videoId: V2, startSec: 33 }] })], { markers })
    expect(errorsOf(noTranscript)).toBe('')
  })

  it('in modalità parziale controlla le lezioni caricate senza percorso né prerequisiti', () => {
    const content = raw([lesson('a', { prerequisites: ['non-caricata'], videos: [{ videoId: V1, startSec: 300 }] })])
    content.path = { stages: [stage('uno', 'core', ['altra'])] }
    expect(checkContent(content, { partial: true }).errors).toEqual([
      `lessons/calma/a.json: startSec 300 oltre la durata di ${V1} (300 s)`,
    ])
  })
})

describe('computeCoverage', () => {
  it('conta coperti, esclusi e in sospeso, ignorando Shorts e bozze', () => {
    const draft = lesson('b', { draft: true, videos: [{ videoId: V2 }], steps: [{ text: both('uno') }, { text: both('due') }, { text: both('tre') }] })
    const { content } = checkContent(
      raw([lesson('a'), draft], {
        videos: [video(V1), video(V2), video('cccccccccc3'), video(SHORT, { kind: 'short' })],
        assignments: { [V2]: { module: 'calma' }, cccccccccc3: { exclude: 'promo' } },
      }),
    )
    const rows = computeCoverage(content!)
    expect(rows.map((r) => [r.video.id, r.status, r.moduleId, r.exclusion])).toEqual([
      [V1, 'coperto', null, null],
      [V2, 'in sospeso', 'calma', null],
      ['cccccccccc3', 'escluso', null, 'promo'],
    ])
  })
})
