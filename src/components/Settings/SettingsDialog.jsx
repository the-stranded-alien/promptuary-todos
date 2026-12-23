// ── Settings ───────────────────────────────────────────────
// The family's sections, in the family's order. About is last.
import { useEffect, useId, useRef, useState } from 'react'
import { Dialog } from '../ui/Dialog.jsx'
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx'
import { Switch } from '../ui/Switch.jsx'
import { ThemePreview } from './ThemePreview.jsx'
import { useStore } from '../../store/context.js'
import { RELEASES } from '../../releases.js'
import { usePrefs, setPrefs, withThemeTransition } from '../../prefs.js'
import { availableThemes, getTheme } from '../../themes.js'
import { useInstall, install } from '../../pwa.js'
import { useBackup, lastBackup } from '../../hooks/useBackup.js'
import { getSnapshots } from '../../db.js'
import { canPersist, isPersisted, requestPersist, storageEstimate, PERSIST_DENIED_HELP } from '../../utils/persist.js'
import { requestNotificationPermission } from '../../hooks/useNotifications.js'
import { toast } from '../../toast.js'
import { Download, Upload, Trash2, Shield, Lock, CheckCircle2, Workspace as WorkspaceIcon, Palette, Sliders, Storage as StorageIcon, Device, History, Info } from '../../icons.jsx'

const SETTINGS_SECTIONS = [
  { label: 'Workspace', icon: WorkspaceIcon },
  { label: 'Appearance', icon: Palette },
  { label: 'Features', icon: Sliders },
  { label: 'Storage', icon: StorageIcon },
  { label: 'App', icon: Device },
  { label: 'Versions', icon: History },
  { label: 'About', icon: Info },
]

const dayText = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

const VIEWS = [['inbox', 'Inbox'], ['today', 'Today'], ['upcoming', 'Upcoming'], ['all', 'All tasks']]

const formatBytes = (n) => {
  if (n == null) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${(n / 1024 ** 3).toFixed(1)} GB`
}

const Section = ({ title, children }) => (
  <section className="settings-section">
    <h3 className="detail-label">{title}</h3>
    {children}
  </section>
)

const Segmented = ({ label, value, options, onChange }) => {
  const id = useId()
  return (
    <div className="switch-row">
      <span className="switch-text"><span className="switch-label" id={id}>{label}</span></span>
      <div className="segmented" role="radiogroup" aria-labelledby={id}>
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

// ── Panels ─────────────────────────────────────────────────

const Workspace = ({ prefs }) => (
  <>
    <Section title="Start-up">
      <div className="switch-row">
        <label className="switch-text" htmlFor="pref-default-view">
          <span className="switch-label">Open on</span>
          <span className="switch-desc">The view you see when the app starts.</span>
        </label>
        <select id="pref-default-view" className="input-base" style={{ width: 'auto' }} value={prefs.defaultView} onChange={e => setPrefs({ defaultView: e.target.value })}>
          {VIEWS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
    </Section>
    <Section title="My day">
      <Switch label="Offer to plan the day" description="Once a day, if nothing is planned, suggest opening My day." checked={prefs.planPrompt} onChange={v => setPrefs({ planPrompt: v })} />
      <div className="switch-row">
        <span className="switch-text"><span className="switch-label">Timeline hours</span><span className="switch-desc">The part of the day shown on the My day timeline.</span></span>
        <span className="flex items-center gap-1">
          <input type="time" className="input-base" style={{ width: 'auto' }} aria-label="Timeline starts" value={prefs.dayStart} onChange={e => e.target.value && setPrefs({ dayStart: e.target.value })} />
          <span className="switch-desc">to</span>
          <input type="time" className="input-base" style={{ width: 'auto' }} aria-label="Timeline ends" value={prefs.dayEnd} onChange={e => e.target.value && setPrefs({ dayEnd: e.target.value })} />
        </span>
      </div>
    </Section>
    <Section title="Calendar">
      <Segmented label="Week starts on" value={prefs.weekStart} options={[[0, 'Sunday'], [1, 'Monday']]} onChange={v => setPrefs({ weekStart: v })} />
    </Section>
  </>
)

const Appearance = ({ prefs }) => {
  const themes = availableThemes(prefs.extraThemes)
  const pick = (id) => withThemeTransition(() => setPrefs({ theme: id }))
  const labelId = useId()
  return (
    <>
      <Section title="Theme">
        <div className="theme-grid" role="radiogroup" aria-labelledby={labelId}>
          <span id={labelId} className="sr-only">Theme</span>
          <button type="button" role="radio" aria-checked={prefs.theme == null} className="theme-card" onClick={() => pick(null)}>
            <span className="theme-mini-split"><ThemePreview theme={getTheme('light')} /><ThemePreview theme={getTheme('dark')} /></span>
            <span className="theme-card-label">System</span>
          </button>
          {themes.map(t => (
            <button key={t.id} type="button" role="radio" aria-checked={prefs.theme === t.id} className="theme-card" onClick={() => pick(t.id)}>
              <ThemePreview theme={t} />
              <span className="theme-card-label">{t.label}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Options">
        <Switch label="Additional themes" description="Show Ocean, Forest, Sun, Nord, Monokai, Solarized and the Neon themes." checked={prefs.extraThemes} onChange={v => setPrefs({ extraThemes: v })} />
        <Switch label="High contrast" description="Stronger text and borders. Works with every theme." checked={prefs.highContrast} onChange={v => setPrefs({ highContrast: v })} />
        <Switch label="Reduce motion" description="Turn off animations, even if your device allows them." checked={prefs.reduceMotion} onChange={v => setPrefs({ reduceMotion: v })} />
        <Segmented label="Density" value={prefs.density} options={[['comfortable', 'Comfortable'], ['compact', 'Compact']]} onChange={v => setPrefs({ density: v })} />
      </Section>
    </>
  )
}

const Features = ({ prefs }) => {
  const voiceSupported = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  const notifySupported = typeof window !== 'undefined' && 'Notification' in window
  const toggleReminders = async (on) => {
    if (!on) { setPrefs({ reminders: false }); return }
    const ok = await requestNotificationPermission()
    if (ok) setPrefs({ reminders: true })
    else toast({ message: 'Notifications are blocked for this site. Allow them in your browser’s site settings, then try again.', tone: 'warning', duration: 9000 })
  }
  return (
    <Section title="Features">
      <Switch
        label="Voice input"
        description={voiceSupported ? 'Show the microphone in the add-task box.' : 'Your browser can’t do speech recognition. Use Chrome, Edge or Safari.'}
        checked={voiceSupported && prefs.voice}
        disabled={!voiceSupported}
        onChange={v => setPrefs({ voice: v })}
      />
      <Switch label="Time tracking" description="Show start/stop timers on tasks and in focus mode." checked={prefs.timers} onChange={v => setPrefs({ timers: v })} />
      <Switch
        label="Reminder notifications"
        description={notifySupported ? 'Show reminders as system notifications with Done and Snooze (while Todos is open). Reminders always show inside the app.' : 'Your browser doesn’t support notifications. Reminders still show inside the app.'}
        checked={notifySupported && prefs.reminders}
        disabled={!notifySupported}
        onChange={toggleReminders}
      />
      <Switch label="Pomodoro timer" description="Focus/break cycles in focus mode, recorded on the task and shown in Stats." checked={prefs.pomodoro} onChange={v => setPrefs({ pomodoro: v })} />
      {prefs.pomodoro && (
        <div className="pomo-settings">
          {[['pomoWork', 'Focus', 1, 120], ['pomoShort', 'Short break', 1, 60], ['pomoLong', 'Long break', 1, 90], ['pomoLongEvery', 'Long break every', 2, 10]].map(([k, label, min, max]) => (
            <label key={k} className="pomo-field">
              <span>{label}</span>
              <span className="flex items-center gap-1">
                <input type="number" className="input-base" min={min} max={max} value={prefs[k]}
                  onChange={e => setPrefs({ [k]: Math.max(min, Math.min(max, Number(e.target.value) || min)) })} />
                <span className="switch-desc">{k === 'pomoLongEvery' ? 'sessions' : 'min'}</span>
              </span>
            </label>
          ))}
          <Switch label="Sound at the end of each phase" checked={prefs.pomoSound} onChange={v => setPrefs({ pomoSound: v })} />
        </div>
      )}
      <Switch
        label="Hide AI features"
        description="Removes “Suggest subtasks”. When shown, it runs on your device with Chrome’s built-in AI and nothing is sent anywhere."
        checked={prefs.hideAI}
        onChange={v => setPrefs({ hideAI: v })}
      />
    </Section>
  )
}

const Row = ({ label, desc, children }) => (
  <div className="switch-row">
    <span className="switch-text"><span className="switch-label">{label}</span>{desc && <span className="switch-desc">{desc}</span>}</span>
    {children}
  </div>
)

const Storage = ({ onClose }) => {
  const { state, clearCompleted, deleteEverything, undo, dispatch } = useStore()
  const { downloadBackup, restoreFromInput, restoreSnapshot } = useBackup()
  const [info, setInfo] = useState({ estimate: null, persisted: null, snapshots: [] })
  const [last, setLast] = useState(lastBackup)
  const [confirming, setConfirming] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    let alive = true
    Promise.all([storageEstimate(), isPersisted(), getSnapshots()]).then(([estimate, persisted, snapshots]) => {
      if (alive) setInfo({ estimate, persisted, snapshots })
    }).catch(() => {})
    return () => { alive = false }
  }, [state.tasks])

  const persist = async () => {
    const r = await requestPersist()
    if (r === 'granted') { setInfo(i => ({ ...i, persisted: true })); toast({ message: 'Protected. Your browser won’t clear this by itself.', tone: 'success' }) }
    else toast({ message: r === 'unsupported' ? 'This browser can’t promise to keep data. Back up to be safe.' : PERSIST_DENIED_HELP, tone: 'warning', duration: 9000 })
  }
  const backUp = () => downloadBackup().then(() => setLast(lastBackup()), () => toast({ message: 'Couldn’t make a backup. Reload the page and try again.', tone: 'warning' }))
  const deleteAll = async () => {
    setConfirming(false)
    try {
      await deleteEverything()
      toast({ message: 'Everything was deleted.', action: { label: 'Undo', onClick: undo }, duration: 20000 })
    } catch { /* the failed save shows its own message */ }
  }

  const done = state.tasks.filter(t => t.completed && !t.parentId).length
  const usage = info.estimate?.usage, quota = info.estimate?.quota
  const counts = [[state.tasks.length, 'task'], [state.projects.length, 'project'], [state.tags.length, 'tag'], [state.lists.length, 'smart list']]
    .filter(([n]) => n).map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`).join(', ')
  const anything = counts || state.trash.length || info.snapshots.length

  return (
    <>
      <Section title="On this device">
        <p className="settings-text">Everything is stored in this browser, on this device. Nothing is uploaded.</p>
        {usage != null && (
          <>
            <Row label="Space used"><span className="switch-desc">{formatBytes(usage)}{quota ? ` of ${formatBytes(quota)} available` : ''}</span></Row>
            {quota ? (
              <div className="usage-bar" role="meter" aria-label="Storage used" aria-valuemin={0} aria-valuemax={quota} aria-valuenow={usage} aria-valuetext={`${formatBytes(usage)} of ${formatBytes(quota)}`}>
                <span style={{ width: `${Math.max(1, Math.min(100, (usage / quota) * 100))}%` }} />
              </div>
            ) : null}
          </>
        )}
        <Row
          label="Keep my data"
          desc={info.persisted ? 'Protected: the browser won’t clear this by itself.'
            : canPersist() ? 'Browsers may clear sites’ data when the disk is nearly full. Ask this one not to.'
            : 'Not available in this browser. Back up now and then.'}
        >
          {info.persisted ? <span className="status-ok"><CheckCircle2 size={16} data-feat="success" />Protected</span>
            : canPersist() && <button type="button" className="btn btn-ghost" onClick={persist}><Shield size={14} /> Keep my data</button>}
        </Row>
      </Section>

      <Section title="Backup">
        <Row label="Back up" desc={`One file with ${counts || 'your settings'}${counts ? ', history and settings' : ''}. ${last ? `Last backup: ${dayText(last)}.` : 'No backup yet.'}`}>
          <button type="button" className="btn btn-primary" onClick={backUp}><Download size={14} /> Back up</button>
        </Row>
        <Row label="Restore" desc="Adds a backup to what’s here, or replaces it. You see what’s inside first.">
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={14} /> Restore…</button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" tabIndex={-1} aria-label="Backup file" onChange={restoreFromInput} />
        </Row>
      </Section>

      <Section title="Saved copies">
        {info.snapshots.length === 0 ? (
          <p className="settings-text">None yet. A copy is saved automatically before every restore.</p>
        ) : (
          <ul className="snapshot-list">
            {info.snapshots.map(s => (
              <li key={s.id}>
                <span>
                  <span className="switch-label">{new Date(s.createdAt).toLocaleString()}</span>
                  <span className="switch-desc">{s.reason} · {s.counts?.tasks ?? s.data.tasks.length} tasks</span>
                </span>
                <button type="button" className="btn btn-ghost" onClick={() => restoreSnapshot(s).catch(() => {})}>Restore this copy</button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Clean up">
        <Row label="Deleted tasks" desc={state.trash.length ? `${state.trash.length} in the trash, each kept for 30 days.` : 'The trash is empty.'}>
          <button type="button" className="btn btn-ghost" onClick={() => { onClose(); dispatch({ type: 'SET_VIEW', view: 'trash' }) }}>Open trash</button>
        </Row>
        <Row label="Completed tasks" desc={done ? `${done} completed task${done > 1 ? 's' : ''} (and their subtasks) move to the trash.` : 'Nothing to clear.'}>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!done}
            onClick={async () => {
              const n = await clearCompleted()
              toast({ message: `Cleared ${n} completed task${n === 1 ? '' : 's'}.`, action: { label: 'Undo', onClick: undo } })
            }}
          >
            Clear completed
          </button>
        </Row>
        <Row label="Delete everything" desc={anything ? 'All tasks, projects, tags, lists, history, trash and saved copies. Your settings stay.' : 'Nothing is saved yet.'}>
          <button type="button" className="btn btn-danger" disabled={!anything} onClick={() => setConfirming(true)}><Trash2 size={14} /> Delete…</button>
        </Row>
      </Section>
      {confirming && (
        <ConfirmDialog title="Delete everything?" confirmLabel="Delete everything" onConfirm={deleteAll} onCancel={() => setConfirming(false)}>
          <p>This deletes {counts ? `your ${counts}, ` : ''}the trash and the saved copies from this browser. Back up first if you may need them again. You can undo it until you close Todos.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

const AppPanel = () => {
  const installState = useInstall()
  return (
    <Section title="Install Todos">
      <p className="settings-text">Installed, Todos opens in its own window, from your dock or home screen. It works offline either way.</p>
      <div className="app-row">
        <img src="/icon-192.png" alt="" width={42} height={42} />
        <span className="switch-text flex-1"><span className="switch-label">Todos</span><span className="switch-desc">Version {__APP_VERSION__}</span></span>
        {installState === 'installed' && <span className="status-ok"><CheckCircle2 size={16} data-feat="success" />Installed</span>}
        {installState === 'available' && <button type="button" className="btn btn-primary" onClick={() => { install().catch(() => {}) }}>Install</button>}
      </div>
      {installState === 'unavailable' && <p className="settings-text">This browser doesn’t offer installing from here. In Chrome or Edge, use the install icon in the address bar. In Safari, choose File → Add to Dock on a Mac, or Share → Add to Home Screen on iPhone and iPad.</p>}
    </Section>
  )
}

const Versions = () => (
  <Section title="What’s new">
    {RELEASES.map(r => (
      <div key={r.version} className="release">
        <h4>{r.version} · {r.title}</h4>
        <time dateTime={r.date}>{dayText(`${r.date}T12:00`)}</time>
        <ul>{r.notes.map(n => <li key={n}>{n}</li>)}</ul>
      </div>
    ))}
  </Section>
)

const About = ({ onOpenHelp, onOpenShortcuts }) => (
  <section className="settings-section">
    <img src="/favicon.svg" alt="" width={48} height={48} />
    <h3 className="dialog-title mt-2">Promptuary Todos</h3>
    <p className="switch-desc">Version {__APP_VERSION__}, built {dayText(`${__BUILD_DATE__}T12:00`)}</p>
    <p className="settings-text">A to-do list with projects, reminders, a board and a day planner. It runs in your browser and works offline.</p>
    <p className="settings-text"><Lock size={14} /> No account, no tracking, and nothing is uploaded.</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-ghost" onClick={onOpenHelp}>Open help</button>
      <button type="button" className="btn btn-ghost" onClick={onOpenShortcuts}>Keyboard shortcuts</button>
      <a className="btn btn-ghost" href="https://promptuary.in" target="_blank" rel="noopener">More Promptuary apps<span className="sr-only"> (opens in a new tab)</span></a>
      <a className="btn btn-ghost" href="https://github.com/the-stranded-alien/promptuary-todos" target="_blank" rel="noopener">Source on GitHub<span className="sr-only"> (opens in a new tab)</span></a>
    </div>
  </section>
)

// ── Dialog ─────────────────────────────────────────────────

export const SettingsDialog = ({ initialSection = 'Workspace', onClose, onOpenHelp, onOpenShortcuts }) => {
  const prefs = usePrefs()
  const [tab, setTab] = useState(SETTINGS_SECTIONS.some(s => s.label === initialSection) ? initialSection : 'Workspace')
  const base = useId()

  const onTabKey = (e) => {
    const i = SETTINGS_SECTIONS.findIndex(s => s.label === tab)
    const next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: SETTINGS_SECTIONS.length - 1 }[e.key]
    if (next == null) return
    e.preventDefault()
    const n = (next + SETTINGS_SECTIONS.length) % SETTINGS_SECTIONS.length
    setTab(SETTINGS_SECTIONS[n].label)
    e.currentTarget.parentElement.children[n]?.focus()
  }

  return (
    <Dialog title="Settings" note="Saved in this browser." onClose={onClose} size="lg" className="settings-dialog">
      <div className="settings-layout">
        <div className="settings-tabs" role="tablist" aria-orientation="vertical" aria-label="Settings sections">
          {SETTINGS_SECTIONS.map(({ label: s, icon: Ic }) => (
            <button
              key={s}
              type="button"
              role="tab"
              id={`${base}-tab-${s}`}
              aria-selected={tab === s}
              aria-controls={`${base}-panel`}
              tabIndex={tab === s ? 0 : -1}
              data-autofocus={tab === s ? true : undefined}
              onClick={() => setTab(s)}
              onKeyDown={onTabKey}
            >
              <Ic size={16} />{s}
            </button>
          ))}
        </div>
        <div className="settings-panel" role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${tab}`} tabIndex={0} key={tab}>
          {tab === 'Workspace' && <Workspace prefs={prefs} />}
          {tab === 'Appearance' && <Appearance prefs={prefs} />}
          {tab === 'Features' && <Features prefs={prefs} />}
          {tab === 'Storage' && <Storage onClose={onClose} />}
          {tab === 'App' && <AppPanel />}
          {tab === 'Versions' && <Versions />}
          {tab === 'About' && <About onOpenHelp={onOpenHelp} onOpenShortcuts={onOpenShortcuts} />}
        </div>
      </div>
    </Dialog>
  )
}
