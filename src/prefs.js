// ── User preferences (localStorage-backed external store) ──
import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { PREFIX, readPref, writePref } from './utils/storage.js'
import { ALL_THEME_CLASSES, htmlClassesFor, getTheme, isTheme } from './themes.js'

export const DEFAULT_PREFS = {
  // Appearance
  theme: null,          // null = follow the OS (light/dark) until the user picks one
  extraThemes: false,
  highContrast: false,
  density: 'comfortable',
  reduceMotion: false,  // on top of the OS setting
  // Workspace
  defaultView: 'inbox',
  weekStart: 0,         // 0 = Sunday, 1 = Monday
  // Features
  voice: true,
  timers: true,
  reminders: false,
  hideAI: false,
  pomodoro: true,
  pomoWork: 25,
  pomoShort: 5,
  pomoLong: 15,
  pomoLongEvery: 4,
  pomoSound: true,
  boardGroup: 'status',
  boardProject: 'all',
  dayHours: 6,
  dayStart: '08:00',
  dayEnd: '19:00',
  planTimeline: true,
  planPrompt: true,
  planPromptedOn: null,
}

// What's saved (or in a backup file) is checked: known settings of the right kind only
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const CHECKS = {
  theme: isTheme,
  density: v => v === 'comfortable' || v === 'compact',
  weekStart: v => v === 0 || v === 1,
  dayStart: v => TIME.test(v),
  dayEnd: v => TIME.test(v),
  planPromptedOn: v => typeof v === 'string',
}
export const cleanPrefs = (raw) => {
  const out = {}
  if (raw == null || typeof raw !== 'object') return out
  for (const [k, fallback] of Object.entries(DEFAULT_PREFS)) {
    if (!Object.hasOwn(raw, k)) continue
    const v = raw[k]
    const nullable = fallback === null && v === null
    const ok = CHECKS[k] ? CHECKS[k](v) : typeof v === typeof fallback && (typeof v !== 'number' || (Number.isFinite(v) && v > 0))
    if (nullable || ok) out[k] = v
  }
  return out
}

export const prefersReducedMotion = () => {
  if (prefs.reduceMotion) return true
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

const systemTheme = () => {
  try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' } catch { return 'light' }
}

const load = () => {
  const stored = readPref('prefs', null)
  if (stored) return { ...DEFAULT_PREFS, ...cleanPrefs(stored) }
  // migrate the v1 "theme" key
  let legacy = null
  try { legacy = localStorage.getItem('theme') } catch { /* ignore */ }
  let highContrast = false
  try { highContrast = window.matchMedia('(prefers-contrast: more)').matches } catch { /* ignore */ }
  return { ...DEFAULT_PREFS, highContrast, theme: legacy === 'dark' || legacy === 'light' ? legacy : null }
}

let prefs = load()
const listeners = new Set()

export const resolvedTheme = (p = prefs) => {
  const t = p.theme ?? systemTheme()
  const theme = getTheme(t)
  return theme.extra && !p.extraThemes ? (theme.dark ? 'dark' : 'light') : theme.id
}

export const applyAppearance = (p = prefs) => {
  const root = document.documentElement
  root.classList.remove(...ALL_THEME_CLASSES, 'high-contrast')
  root.classList.add(...htmlClassesFor(resolvedTheme(p), { highContrast: p.highContrast }))
  root.dataset.density = p.density
  if (p.reduceMotion) root.dataset.motion = 'reduce'
  else delete root.dataset.motion
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg-app').trim() || meta.content
}

export const getPrefs = () => prefs

export const setPrefs = (patch) => {
  if (readPref('prefs', null)) prefs = load() // another tab may have changed something
  prefs = { ...prefs, ...(typeof patch === 'function' ? patch(prefs) : patch) }
  writePref('prefs', prefs)
  applyAppearance(prefs)
  listeners.forEach(l => l())
}

// Settings follow in every open tab
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== `${PREFIX}prefs` && e.key !== null) return
    prefs = load()
    applyAppearance(prefs)
    listeners.forEach(l => l())
  })
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const usePrefs = () => useSyncExternalStore(subscribe, getPrefs)

// Smooth theme change with the View Transitions API when available
export const withThemeTransition = (update) => {
  if (!document.startViewTransition || prefersReducedMotion()) { update(); return }
  document.startViewTransition(() => flushSync(update))
}

// Follow OS changes while the user hasn't picked a theme
if (typeof window !== 'undefined' && window.matchMedia) {
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (prefs.theme == null) { applyAppearance(); listeners.forEach(l => l()) }
    })
  } catch { /* ignore */ }
}
