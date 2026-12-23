// ── One quiet card, the first time Todos opens after an update ──
import { useState } from 'react'
import { Zap, X } from '../icons.jsx'
import { RELEASES } from '../releases.js'
import { readPref, writePref } from '../utils/storage.js'
import { IconButton } from './ui/IconButton.jsx'

// Read once, before anything is saved. Versions before 0.3.0 didn't save theirs,
// so people who have settings or tasks have used an older one.
const last = readPref('last-version', null)
const hadPrefs = readPref('prefs', null) != null

export const WhatsNew = ({ hasTasks, onShowAll }) => {
  const [shown, setShown] = useState(() => {
    const updated = last ? last !== __APP_VERSION__ : hadPrefs || hasTasks
    if (last !== __APP_VERSION__) writePref('last-version', __APP_VERSION__)
    return updated
  })
  if (!shown) return null
  const release = RELEASES[0]
  return (
    <aside className="whats-new no-print" aria-labelledby="whats-new">
      <div className="whats-new-head">
        <Zap size={18} />
        <h2 id="whats-new">What’s new in {release.version}</h2>
        <IconButton label="Close" icon={X} size={14} small onClick={() => setShown(false)} tooltipAlign="end" />
      </div>
      <ul>{release.notes.map(n => <li key={n}>{n}</li>)}</ul>
      <button type="button" className="btn btn-ghost" onClick={() => { setShown(false); onShowAll() }}>See all versions</button>
    </aside>
  )
}
