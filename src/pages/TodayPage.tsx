import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EntryDialog } from '../components/EntryDialog.tsx'
import { lessonsById, modulesById, path } from '../content/index.ts'
import { useI18n } from '../i18n/useI18n.ts'
import { formatDay, toLocalIsoDate } from '../logic/format.ts'
import { weekStats } from '../logic/progress.ts'
import { suggestToday } from '../logic/suggestToday.ts'
import { useAppStore } from '../store/useAppStore.ts'
import ui from '../ui.module.css'

export function TodayPage() {
  const { language, t } = useI18n()
  const progress = useAppStore((state) => state.progress)
  const diary = useAppStore((state) => state.diary)
  const dogName = useAppStore((state) => state.settings.dogName)
  const [sessionLessonId, setSessionLessonId] = useState<string | null>(null)

  const today = toLocalIsoDate(new Date())
  const suggestions = useMemo(
    () => suggestToday({ path, lessons: lessonsById, progress, diary }),
    [progress, diary],
  )
  const week = weekStats(diary, today)

  return (
    <div className={ui.page}>
      <header>
        <h1 className={ui.title}>{t.today.title(dogName)}</h1>
        <p className={ui.muted}>{formatDay(today, language)}</p>
      </header>

      <section className={ui.stack} aria-labelledby="today-suggestions">
        <h2 id="today-suggestions" className={ui.sectionTitle}>
          {t.today.suggested}
        </h2>
        {suggestions.length === 0 && (
          <p className={ui.card}>
            {t.today.nothing.before}
            <Link to="/percorso">{t.today.nothing.link}</Link>
            {t.today.nothing.after}
          </p>
        )}
        {suggestions.map(({ lessonId, reason }) => {
          const lesson = lessonsById.get(lessonId)
          if (!lesson) return null
          return (
            <article key={lessonId} className={ui.card}>
              <div className={ui.row}>
                <span className={reason === 'review' ? ui.badgeAccent : ui.badge}>{t.reason[reason]}</span>
                <span className={ui.muted}>
                  {modulesById.get(lesson.moduleId)?.title[language]}
                  {lesson.sessionMinutes !== undefined && ` · ${lesson.sessionMinutes} min`}
                </span>
              </div>
              <Link className={ui.cardLink} to={`/lezione/${lesson.id}`}>
                {lesson.title[language]}
              </Link>
              <p className={ui.muted}>{lesson.goal[language]}</p>
              <div>
                <button type="button" className={ui.buttonPrimary} onClick={() => setSessionLessonId(lesson.id)}>
                  {t.logSession}
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <section className={ui.card} aria-labelledby="today-week">
        <h2 id="today-week" className={ui.sectionTitle}>
          {t.today.week}
        </h2>
        <p>{t.today.weekStats(week.sessions, week.minutes)}</p>
      </section>

      {sessionLessonId && <EntryDialog lessonId={sessionLessonId} onClose={() => setSessionLessonId(null)} />}
    </div>
  )
}
