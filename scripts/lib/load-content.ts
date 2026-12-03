import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { RawContent } from './content-checks.ts'
import { parseMarkers } from './json3.ts'
import { CONTENT, TRANSCRIPTS } from './paths.ts'

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(join(CONTENT, file), 'utf8'))
  } catch (error) {
    throw new Error(`content/${file}: ${(error as Error).message}`)
  }
}

// Le trascrizioni esistono solo in locale: dove mancano, il controllo dei minutaggi non si fa
function loadMarkers(): RawContent['markers'] {
  if (!existsSync(TRANSCRIPTS)) return undefined
  return new Map(
    readdirSync(TRANSCRIPTS)
      .filter((name) => name.endsWith('.md'))
      .map((name) => [name.slice(0, -'.md'.length), parseMarkers(readFileSync(join(TRANSCRIPTS, name), 'utf8'))]),
  )
}

// onlyLessons: carica solo questi file (percorsi relativi a content/lessons) invece di tutte le lezioni
export function loadRawContent(onlyLessons?: string[]): RawContent {
  const lessonsDir = join(CONTENT, 'lessons')
  const lessonFiles =
    onlyLessons ??
    (existsSync(lessonsDir)
      ? readdirSync(lessonsDir, { recursive: true, encoding: 'utf8' })
          .filter((name) => name.endsWith('.json'))
          .map((name) => name.replaceAll('\\', '/'))
          .sort()
      : [])
  return {
    videos: readJson('catalog/videos.json'),
    modules: readJson('modules.json'),
    path: readJson('path.json'),
    assignments: readJson('catalog/assignments.json'),
    lessonFiles: lessonFiles.map((file) => ({ file, json: readJson(`lessons/${file}`) })),
    markers: loadMarkers(),
  }
}
