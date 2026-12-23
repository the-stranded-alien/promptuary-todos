// ── Toast store: one toast at a time ───────────────────────
import { useSyncExternalStore } from 'react'

let current = null
let waiting = null // a message that stays (an update): comes back after a short one
let seq = 0
const listeners = new Set()
const emit = () => listeners.forEach(l => l())

// toast({ message, tone: 'info'|'success'|'warning', action: { label, onClick }, duration })
export const toast = (opts) => {
  const t = typeof opts === 'string' ? { message: opts } : opts
  if (current?.duration === 0) waiting = current
  current = { tone: 'info', duration: t.action ? 8000 : 4000, ...t, id: ++seq }
  emit()
  return current.id
}

export const currentToast = () => current

export const dismissToast = (id) => {
  if (!current || (id != null && current.id !== id)) return
  current = current.duration === 0 ? null : waiting
  waiting = null
  emit()
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useToast = () => useSyncExternalStore(subscribe, () => current)
