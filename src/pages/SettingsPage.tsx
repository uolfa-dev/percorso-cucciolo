import { useRef, useState, type ChangeEvent } from 'react'
import { LANGUAGES } from '../content/schema.ts'
import { LANGUAGE_NAMES } from '../i18n/strings.ts'
import { useI18n } from '../i18n/useI18n.ts'
import { createBackup, parseBackup } from '../logic/backup.ts'
import { toLocalIsoDate } from '../logic/format.ts'
import { useAppStore } from '../store/useAppStore.ts'
import ui from '../ui.module.css'

export function SettingsPage() {
  const { language, t } = useI18n()
  const dogName = useAppStore((state) => state.settings.dogName)
  const setDogName = useAppStore((state) => state.setDogName)
  const setLanguage = useAppStore((state) => state.setLanguage)
  const replaceData = useAppStore((state) => state.replaceData)
  const resetData = useAppStore((state) => state.resetData)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  function exportBackup() {
    const { progress, diary, settings } = useAppStore.getState()
    const backup = createBackup({ progress, diary, settings })
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `percorso-cucciolo-${toLocalIsoDate(new Date())}.json`
    link.click()
    // Alcuni browser annullano il download se l'URL viene revocato subito
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Permette di riscegliere lo stesso file dopo un errore
    event.target.value = ''
    if (!file) return
    const result = parseBackup(await file.text())
    if (!result.ok) {
      setMessage({ error: true, text: `${t.settings.invalid}\n${result.details ?? t.settings.notJson}` })
      return
    }
    const { diary, progress } = result.data
    const summary = t.settings.summary(diary.length, Object.keys(progress).length)
    if (!window.confirm(t.settings.confirmImport(summary))) return
    replaceData(result.data)
    setMessage({ error: false, text: t.settings.imported(summary) })
  }

  function reset() {
    if (!window.confirm(t.settings.confirmReset)) return
    resetData()
    setMessage({ error: false, text: t.settings.resetDone })
  }

  function changeLanguage(event: ChangeEvent<HTMLSelectElement>) {
    const next = LANGUAGES.find((code) => code === event.target.value)
    if (!next) return
    setLanguage(next)
    // Il messaggio mostrato è scritto nella lingua precedente
    setMessage(null)
  }

  return (
    <div className={ui.page}>
      <h1 className={ui.title}>{t.settings.title}</h1>

      <section className={ui.card} aria-labelledby="settings-dog">
        <h2 id="settings-dog" className={ui.sectionTitle}>
          {t.settings.dog}
        </h2>
        <label className={ui.field}>
          {t.settings.name}
          <input
            className={ui.input}
            type="text"
            maxLength={40}
            autoComplete="off"
            value={dogName}
            onChange={(e) => setDogName(e.target.value)}
          />
        </label>
      </section>

      <section className={ui.card} aria-labelledby="settings-language">
        <h2 id="settings-language" className={ui.sectionTitle}>
          {t.settings.language}
        </h2>
        <select className={ui.input} aria-labelledby="settings-language" value={language} onChange={changeLanguage}>
          {LANGUAGES.map((code) => (
            <option key={code} value={code} lang={code}>
              {LANGUAGE_NAMES[code]}
            </option>
          ))}
        </select>
      </section>

      <section className={ui.card} aria-labelledby="settings-data">
        <h2 id="settings-data" className={ui.sectionTitle}>
          {t.settings.data}
        </h2>
        <p className={ui.muted}>{t.settings.dataIntro}</p>
        <div className={ui.row}>
          <button type="button" className={ui.button} onClick={exportBackup}>
            {t.settings.exportBackup}
          </button>
          <button type="button" className={ui.button} onClick={() => fileInputRef.current?.click()}>
            {t.settings.importBackup}
          </button>
          <button type="button" className={ui.buttonDanger} onClick={reset}>
            {t.settings.reset}
          </button>
          <input ref={fileInputRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
        </div>
        {message && (
          <p className={message.error ? ui.error : ui.notice} role={message.error ? 'alert' : 'status'}>
            {message.text}
          </p>
        )}
      </section>

      <section className={ui.card} aria-labelledby="settings-credits">
        <h2 id="settings-credits" className={ui.sectionTitle}>
          {t.settings.credits}
        </h2>
        <p>
          {t.settings.creditsText.before}
          <a href="https://www.youtube.com/@kikopup" target="_blank" rel="noopener noreferrer">
            Kikopup
          </a>
          {t.settings.creditsText.middle}
          <a href="https://dogmantics.com/" target="_blank" rel="noopener noreferrer">
            Dogmantics
          </a>
          {t.settings.creditsText.after}
        </p>
        <p className={ui.muted}>{t.settings.disclaimer}</p>
      </section>
    </div>
  )
}
