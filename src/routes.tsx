import { useEffect } from 'react'
import { Link, Outlet, ScrollRestoration, type RouteObject } from 'react-router-dom'
import { BottomNav } from './components/BottomNav.tsx'
import { useI18n } from './i18n/useI18n.ts'
import { DiaryPage } from './pages/DiaryPage.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { PathPage } from './pages/PathPage.tsx'
import { SettingsPage } from './pages/SettingsPage.tsx'
import { TodayPage } from './pages/TodayPage.tsx'
import ui from './ui.module.css'

function Layout() {
  const { language } = useI18n()
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <>
      <main>
        <Outlet />
      </main>
      <BottomNav />
      <ScrollRestoration />
    </>
  )
}

function NotFoundPage() {
  const { t } = useI18n()
  return (
    <div className={ui.page}>
      <h1 className={ui.title}>{t.notFound.title}</h1>
      <p>
        <Link to="/">{t.notFound.back}</Link>
      </p>
    </div>
  )
}

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'percorso', element: <PathPage /> },
      { path: 'lezione/:id', element: <LessonPage /> },
      { path: 'diario', element: <DiaryPage /> },
      { path: 'impostazioni', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
