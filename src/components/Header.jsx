// ── Header ─────────────────────────────────────────────────
import { useRef, useEffect } from 'react'
import { Search, Command, HelpCircle, Download, Upload, PanelLeftClose, PanelLeft, X, Settings, Calendar, MoreHorizontal } from '../icons.jsx'
import { useStore } from '../store/context.js'
import { usePrefs, setPrefs, resolvedTheme, withThemeTransition } from '../prefs.js'
import { useBackup } from '../hooks/useBackup.js'
import { exportCalendar } from '../utils/calendarExport.js'
import { useMediaQuery, NARROW } from '../hooks/useMediaQuery.js'
import { getTheme, nextTheme } from '../themes.js'
import { ThemeIcon } from './ThemeIcon.jsx'
import { IconButton } from './ui/IconButton.jsx'
import { MenuButton } from './ui/Menu.jsx'

export const Header = ({ onOpenHelp, onOpenSettings, onOpenCommandPalette, sidebarVisible, onToggleSidebar }) => {
  const { state, dispatch } = useStore()
  const prefs = usePrefs()
  const theme = resolvedTheme(prefs)
  const upcoming = nextTheme(theme, prefs.extraThemes)
  const cycleTheme = () => withThemeTransition(() => setPrefs({ theme: upcoming }))
  const searchRef = useRef(null)
  const fileRef = useRef(null)

  // Focus search via global event (triggered by '/' hotkey)
  useEffect(() => {
    const focus = () => { searchRef.current?.focus(); searchRef.current?.select() }
    window.addEventListener('focus-search', focus)
    return () => window.removeEventListener('focus-search', focus)
  }, [])

  const { downloadBackup, downloadCSV, restoreFromInput } = useBackup()

  const narrow = useMediaQuery(NARROW)
  const themeLabel = `Switch to ${getTheme(upcoming).label.toLowerCase()} theme`
  const dataItems = [
    { label: 'Back up (.json)', icon: Download, onSelect: () => { downloadBackup().catch(() => {}) } },
    { label: 'Export tasks as CSV', icon: Download, onSelect: downloadCSV },
    { label: 'Export to calendar (.ics)', icon: Calendar, onSelect: () => exportCalendar(state.tasks) },
    { separator: true },
    { label: 'Restore…', icon: Upload, onSelect: () => fileRef.current?.click() },
  ]
  const goHome = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return // a new tab or window
    e.preventDefault()
    dispatch({ type: 'SET_VIEW', view: prefs.defaultView })
  }

  return (
    <header className="app-header surface-header no-print">
      <div className="header-start">
        <IconButton
          label={sidebarVisible ? 'Hide sidebar' : 'Show sidebar'}
          icon={sidebarVisible ? PanelLeftClose : PanelLeft}
          onClick={onToggleSidebar}
          aria-expanded={sidebarVisible}
          tooltipAlign="start"
        />
        <a className="lockup" href="/" aria-label="Promptuary Todos, home" onClick={goHome}>
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span className="lockup-text"><b>Promptuary</b> <span>Todos</span></span>
        </a>
      </div>

      <div className="header-search relative" role="search" aria-label="Search tasks">
        <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
        <input
          ref={searchRef}
          className="input-base"
          type="search"
          style={{ paddingLeft: 30, paddingRight: state.searchQuery ? 34 : 10 }}
          placeholder="Search tasks…"
          value={state.searchQuery}
          onChange={e => dispatch({ type: 'SET_SEARCH', query: e.target.value })}
          onKeyDown={e => { if (e.key === 'Escape' && state.searchQuery) { e.preventDefault(); dispatch({ type: 'SET_SEARCH', query: '' }) } }}
          aria-label="Search tasks"
        />
        {state.searchQuery && (
          <IconButton
            label="Clear search"
            icon={X}
            size={12}
            small
            onClick={() => { dispatch({ type: 'SET_SEARCH', query: '' }); searchRef.current?.focus() }}
            style={{ position: 'absolute', right: 2, top: '50%', transform: 'translateY(-50%)' }}
          />
        )}
      </div>

      <div className="header-end">
        {narrow ? (
          <MenuButton
            label="More"
            icon={MoreHorizontal}
            align="end"
            items={[
              { label: 'Command palette', icon: Command, onSelect: onOpenCommandPalette },
              { label: themeLabel, icon: ({ size }) => <ThemeIcon theme={upcoming} size={size} />, onSelect: cycleTheme },
              { separator: true },
              ...dataItems,
            ]}
          />
        ) : (
          <>
            <MenuButton label="Back up and export" icon={Download} buttonProps={{ 'data-feat': 'success' }} items={dataItems} />
            <IconButton label="Command palette" tooltip="Command palette (Ctrl/⌘+K)" icon={Command} onClick={onOpenCommandPalette} />
            <IconButton label={themeLabel} onClick={cycleTheme}>
              <ThemeIcon key={theme} theme={theme} size={16} className="theme-icon-enter" />
            </IconButton>
          </>
        )}
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={restoreFromInput} aria-label="Backup file" tabIndex={-1} />
        <IconButton label="Settings" tooltip="Settings (Ctrl/⌘+,)" icon={Settings} onClick={onOpenSettings} />
        <IconButton label="Help" icon={HelpCircle} onClick={onOpenHelp} tooltipAlign="end" />
      </div>
    </header>
  )
}
