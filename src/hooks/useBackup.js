// ── Backup download / restore (shared by the header and Settings) ──
import { useCallback, useSyncExternalStore } from 'react'
import { useStore } from '../store/context.js'
import * as dbUtils from '../db.js'
import { exportJSON, exportCSV } from '../utils/export.js'
import { makeBackup, mergeBackup, validateBackup } from '../utils/backup.js'
import { cleanPrefs, getPrefs, setPrefs } from '../prefs.js'
import { toast } from '../toast.js'
import { readPref, writePref } from '../utils/storage.js'

// The backup waiting for an answer in the restore dialog
let pending = null
const listeners = new Set()
export const askRestore = (backup) => { pending = backup; listeners.forEach(l => l()) }
export const usePendingRestore = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => pending)

export const lastBackup = () => readPref('last-backup', null)

const MONTH = 30 * 86_400_000
// One quiet reminder a month for people with real work here and no recent backup
export const backupIsDue = (taskCount, now = Date.now()) => {
  if (taskCount < 10) return false
  const last = Math.max(lastBackup() ?? 0, readPref('backup-reminder', 0))
  if (last && now - last < MONTH) return false
  writePref('backup-reminder', now)
  return !!last // the first time only starts the clock
}

export const useBackup = () => {
  const { importData, undo } = useStore()

  const downloadBackup = useCallback(async () => {
    const data = await dbUtils.exportAll()
    exportJSON(makeBackup(data, getPrefs()))
    writePref('last-backup', Date.now())
    toast({ message: `Backed up: ${data.tasks.length} tasks, ${data.projects.length} projects, ${data.tags.length} tags.`, tone: 'success' })
  }, [])

  const downloadCSV = useCallback(async () => {
    const data = await dbUtils.exportAll()
    exportCSV(data.tasks, data.projects, data.tags)
    toast({ message: 'CSV downloaded.', tone: 'success' })
  }, [])

  // For <input type="file" onChange={restoreFromInput}>
  const restoreFromInput = useCallback(async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    let raw
    try {
      raw = JSON.parse(await file.text())
    } catch {
      toast({ message: `“${file.name}” isn’t a Todos backup: it isn’t valid JSON.`, tone: 'warning' })
      return
    }
    const result = validateBackup(raw)
    if (!result.ok) {
      toast({ message: `Couldn’t restore “${file.name}”. ${result.error}`, tone: 'warning', duration: 9000 })
      return
    }
    askRestore({ ...result, name: file.name })
  }, [])

  // From the restore dialog. mode: 'add' | 'replace'
  const restore = useCallback(async (backup, mode) => {
    await importData(mode === 'add' ? mergeBackup(await dbUtils.exportAll(), backup.data) : backup.data)
    if (mode === 'replace' && backup.settings) setPrefs(cleanPrefs(backup.settings))
    toast({
      message: `${mode === 'add' ? 'Added' : 'Restored'} the backup. Your previous data was saved first.`,
      tone: 'success',
      action: { label: 'Undo', onClick: undo },
      duration: 10000,
    })
  }, [importData, undo])

  const restoreSnapshot = useCallback(async (snap) => {
    await importData(snap.data)
    toast({
      message: `Restored the copy from ${new Date(snap.createdAt).toLocaleString()}. Your current data was saved first.`,
      tone: 'success',
      action: { label: 'Undo', onClick: undo },
      duration: 10000,
    })
  }, [importData, undo])

  return { downloadBackup, downloadCSV, restoreFromInput, restore, restoreSnapshot }
}
