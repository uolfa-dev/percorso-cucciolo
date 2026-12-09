import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { beforeAll, describe, expect, it, vi } from 'vitest'

// Indirizzo, testo atteso in italiano, testo atteso in inglese
const pages = [
  ['/', 'Sessioni consigliate', 'Suggested sessions'],
  ['/percorso', 'Ripartire dalle basi giuste', 'Starting again from solid basics'],
  ['/lezione/segnale-di-rilascio', 'Quando passare oltre', 'When to move on'],
  ['/lezione/rilascio-da-cuccia-e-divano', 'Prima di questa lezione', 'Before this lesson'],
  ['/lezione/inesistente', 'Lezione non trovata', 'Lesson not found'],
  ['/diario', 'Il diario è vuoto', 'The diary is empty'],
  ['/impostazioni', 'non affiliato', 'not affiliated'],
  ['/altro', 'Pagina non trovata', 'Page not found'],
]

describe.each([
  { browser: 'it-IT', shown: 0, hidden: 1 },
  { browser: 'en-US', shown: 1, hidden: 0 },
])('pagine con il browser in $browser', ({ browser, shown, hidden }) => {
  let routes: RouteObject[]

  // renderToString legge lo stato iniziale dello store: la lingua è quella del browser al caricamento dei moduli
  beforeAll(async () => {
    vi.resetModules()
    vi.stubGlobal('navigator', { languages: [browser] })
    ;({ routes } = await import('./routes.tsx'))
  })

  it.each(pages)('%s si disegna con i contenuti reali', (url, ...texts) => {
    const html = renderToString(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [url] })} />)
    expect(html).toContain(texts[shown])
    expect(html).not.toContain(texts[hidden])
  })
})
