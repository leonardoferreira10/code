// US-10: pure helpers for the backup file (no Vue, no browser APIs).

import { dateKey } from '@/utils/pantry'

export const BACKUP_APP = 'SmartPantry'
export const BACKUP_VERSION = 1

/** Wraps the app data with the information needed to recognise the file when it is imported. */
export function createBackup(data, exportedAt = new Date()) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    data,
  }
}

/** e.g. "smartpantry-backup-2026-12-04.json" */
export function backupFileName(date = new Date()) {
  return `smartpantry-backup-${dateKey(date)}.json`
}
