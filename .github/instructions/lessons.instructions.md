---
description: Regole per scrivere e rivedere le lezioni di content/lessons a partire dalle trascrizioni dei video Kikopup
applyTo: "content/**"
---

# Scrivere le lezioni

Le lezioni sono schede originali, in italiano e in inglese, tratte dai tutorial del canale YouTube Kikopup (Emily Larlham). Sito e repository sono pubblici: le trascrizioni restano in `data/` e non vanno mai copiate nel repo.

## Fonti

- Leggi per intero `data/transcripts/<videoId>.md` di ogni video che citi, descrizione e capitoli compresi. Se il file manca, esegui `npm run ingest` e `npm run transcripts`: non scrivere a memoria.
- Riporta solo tecniche, criteri e avvertenze che l'autrice dà in quei video. Nel dubbio ometti. Niente consigli presi altrove.
- Scrivi istruzioni sintetiche con parole tue: mai tradurre o parafrasare da vicino la trascrizione, al massimo una frase breve citata. Vale anche per la versione inglese: non ricopiare le frasi dell'autrice. La dimostrazione resta nel video.
- I sottotitoli automatici sbagliano nomi e termini: se un passaggio non è chiaro, non usarlo.

## Che cosa diventa una lezione

- Una lezione è un esercizio che si può insegnare in una serie di sessioni.
- Più video sullo stesso esercizio diventano una lezione con più `videos`. Una serie in più parti diventa più lezioni collegate da `prerequisites`.
- Se i video insegnano lo stesso esercizio in modi diversi, la lezione segue il tutorial completo più recente; gli altri vanno in `videos` con una `label`.
- Un video di soli principi diventa una lezione solo se se ne ricavano almeno 3 passi pratici; altrimenti aggancialo come video aggiuntivo alla lezione più vicina.
- Una raccolta che rimonta tutorial già pubblicati si aggancia come video aggiuntivo alla lezione principale del tema: bastano descrizione e capitoli, non servono passi dedicati.
- Un video senza trascrizione si aggancia come video aggiuntivo se titolo e descrizione identificano l'esercizio; altrimenti si esclude in `content/catalog/assignments.json` con motivo `senza-trascrizione`.

## File e campi

Il file è `content/lessons/<moduleId>/<id>.json`, con lo schema `LessonSchema` di `src/content/schema.ts`. Ogni lezione compare in una sola tappa di `content/path.json`.

Ogni testo mostrato nell'app è una coppia `{ "it": "…", "en": "…" }`: `title`, `summary`, `goal`, `criteria`, `safetyNote`, le voci di `equipment` e `mistakes`, il `text` dei passi e la `label` dei video. Lo stesso vale per `title` e `description` in `content/modules.json` e `content/path.json`. Le due versioni dicono le stesse cose: stessi passi, stessi numeri, stesse avvertenze.

| Campo | Regola |
|---|---|
| `id` | Kebab-case, uguale al nome del file: il nome italiano dell'esercizio, anche se la lezione è nelle due lingue. |
| `title` | Nome dell'esercizio, senza maiuscole enfatiche né punti esclamativi. |
| `summary` | Al massimo 2 frasi: che cosa impara il cane e a che cosa serve. |
| `goal` | Una frase: il comportamento osservabile a fine lezione. |
| `prerequisites` | Solo lezioni che il video dà per acquisite. Una lezione delle tappe `core` non può dipendere da una `extra`. |
| `equipment` | Solo ciò che si usa nel video. |
| `sessionMinutes` | Solo se il video indica una durata; altrimenti ometti il campo. |
| `steps` | Da 3 a 8, in ordine di esecuzione: una frase all'imperativo, seconda persona singolare. |
| `criteria` | Il criterio dell'autrice per passare oltre; se non lo dà, il risultato dell'ultimo passo. |
| `mistakes` | Gli errori che l'autrice segnala; lista vuota se non ne segnala. |
| `safetyNote` | Le avvertenze dell'autrice (per esempio rivolgersi a un professionista in caso di aggressività), solo se presenti. |
| `videos` | Il primo è il video principale; gli altri hanno una `label` che dice che cosa aggiungono. |
| `draft` | `true` solo per una scheda non ancora verificata sulla trascrizione. |

## Minutaggi

Ogni passo spiegato nel video ha `videoId` e `startSec`. `startSec` è il marcatore `[mm:ss]` del paragrafo della trascrizione, o del capitolo, in cui inizia quella spiegazione, convertito in secondi; `0` è l'inizio del video. Non stimare: la validazione rifiuta i valori che non sono marcatori. Se non trovi il punto, ometti entrambi i campi.

## Lingua

Italiano:

- Dai del tu. Frasi brevi, niente punti esclamativi né superlativi.
- Usa i termini di `content/glossary.json`: «segnale», mai «comando».
- Scrivi i segnali vocali tra virgolette basse («lascia») e non usare l'inglese quando il glossario ha il termine italiano.
- Misure nel sistema metrico.

Inglese:

- Inglese americano. Rivolgiti a chi legge con «you» e l'imperativo; il cane è «your dog», ripreso con «they» e «them»; l'autrice è «the author». Stesso tono dell'italiano: frasi brevi, niente punti esclamativi né superlativi.
- Usa i termini della colonna `en` del glossario: «cue», mai «command».
- Scrivi i segnali vocali tra virgolette alte curve (“leave it”), con le parole che l'autrice dice nel video: controllale nella trascrizione.
- Misure nell'unità usata dall'autrice, seguite dal valore metrico tra parentesi: «10 to 15 feet (3 to 4.5 meters)».

## Dopo aver scritto

1. Controlla la lezione da sola: `node scripts/validate-content.ts content/lessons/<moduleId>/<id>.json`.
2. Aggiungi l'id della lezione alla tappa giusta di `content/path.json`.
3. Se un video è nel modulo sbagliato o va escluso, correggi `content/catalog/assignments.json`.
4. Esegui `npm run content:validate` e `npm run content:coverage`.
