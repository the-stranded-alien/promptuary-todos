// ── Dialog keyboard handling ───────────────────────────────
// Focus once on open, Escape closes the topmost dialog, focus returns to
// whatever was focused before. Callbacks are read from a ref so parent
// re-renders never steal focus.
import { useEffect, useRef, useSyncExternalStore } from 'react'

const stack = []
const listeners = new Set()
const emit = () => listeners.forEach(l => l())
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
const topBox = () => stack[stack.length - 1]?.box ?? null

// The element of the topmost open dialog, or null. Messages show inside it.
export const useTopDialog = () => useSyncExternalStore(subscribe, topBox, () => null)

export function useDialogKeys(onClose, { focus, canClose, box } = {}) {
  const latest = useRef({ onClose, canClose, focus })
  useEffect(() => { latest.current = { onClose, canClose, focus } })
  useEffect(() => {
    const token = { box: box?.current ?? null }
    stack.push(token)
    emit()
    const previous = document.activeElement
    latest.current.focus?.()
    const onKey = (e) => {
      if (e.key !== 'Escape' || stack[stack.length - 1] !== token) return
      const { canClose: cc, onClose: close } = latest.current
      if (cc && !cc()) return
      e.preventDefault()
      e.stopPropagation()
      close()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      stack.splice(stack.indexOf(token), 1)
      emit()
      if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus()
    }
  }, [box])
}
