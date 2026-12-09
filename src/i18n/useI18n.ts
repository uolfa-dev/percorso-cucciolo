import { useAppStore } from '../store/useAppStore.ts'
import { STRINGS } from './strings.ts'

export function useI18n() {
  const language = useAppStore((state) => state.language)
  return { language, t: STRINGS[language] }
}
