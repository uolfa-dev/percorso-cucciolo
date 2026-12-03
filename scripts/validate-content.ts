import { checkContent } from './lib/content-checks.ts'
import { loadRawContent } from './lib/load-content.ts'

// Con argomenti controlla solo quei file di lezione, senza i controlli che richiedono tutte le lezioni
const only = process.argv.slice(2).map((file) => file.replaceAll('\\', '/').replace(/^(\.\/)?content\/lessons\//, ''))
const partial = only.length > 0

const { errors, content } = checkContent(loadRawContent(partial ? only : undefined), { partial })
if (errors.length > 0 || !content) {
  console.error(errors.join('\n'))
  console.error(`\nContenuti non validi: ${errors.length} errori.`)
  process.exit(1)
}

if (partial) {
  console.log(`Lezioni valide: ${content.lessons.map((lesson) => lesson.id).join(', ')}. Percorso e prerequisiti non controllati.`)
  process.exit(0)
}

const drafts = content.lessons.filter((lesson) => lesson.draft).length
console.log(
  `Contenuti validi: ${content.lessons.length} lezioni (${drafts} bozze), ${content.modules.length} moduli, ` +
    `${content.path.stages.length} tappe, ${content.videos.length} video in catalogo.`,
)
