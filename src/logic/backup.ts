import { z } from 'zod'
import { BackupSchema, type Backup } from '../content/schema.ts'
import type { AppData } from '../store/useAppStore.ts'

export function createBackup(data: AppData, now = new Date()): Backup {
  return {
    version: 1,
    exportedAt: now.toISOString(),
    progress: data.progress,
    diary: data.diary,
    settings: data.settings,
  }
}

// details: null se il file non è nemmeno JSON
export function parseBackup(text: string): { ok: true; data: AppData } | { ok: false; details: string | null } {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, details: null }
  }
  const result = BackupSchema.safeParse(json)
  if (!result.success) return { ok: false, details: z.prettifyError(result.error) }
  const { progress, diary, settings } = result.data
  return { ok: true, data: { progress, diary, settings } }
}
