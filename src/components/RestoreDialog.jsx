// ── What's in a backup, and how to bring it back ───────────
import { useRef } from 'react'
import { Dialog } from './ui/Dialog.jsx'
import { useStore } from '../store/context.js'
import { askRestore, usePendingRestore, useBackup } from '../hooks/useBackup.js'

const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

export const RestoreDialog = () => {
  const backup = usePendingRestore()
  const { state } = useStore()
  const { restore } = useBackup()
  const mainRef = useRef(null)
  if (!backup) return null
  const { tasks, projects, tags } = backup.data
  const close = () => askRestore(null)
  const go = (mode) => { close(); restore(backup, mode).catch(() => {}) } // a failed save shows its own message
  const empty = !state.tasks.length && !state.projects.length
  return (
    <Dialog
      title="Restore this backup?"
      size="md"
      onClose={close}
      initialFocus={mainRef}
      footer={<>
        <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
        {!empty && <button type="button" className="btn btn-ghost" onClick={() => go('replace')}>Replace everything</button>}
        <button ref={mainRef} type="button" className="btn btn-primary" onClick={() => go(empty ? 'replace' : 'add')}>{empty ? 'Restore' : 'Add to what’s here'}</button>
      </>}
    >
      <p className="settings-text">
        <strong>{count(tasks.length, 'task')}, {count(projects.length, 'project')} and {count(tags.length, 'tag')}</strong>
        {backup.at ? ` from ${new Date(backup.at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}, in “{backup.name}”.
      </p>
      {!empty && (
        <p className="settings-text">
          Adding deletes nothing, and keeps the newer copy of a task that’s in both. Replacing swaps all your tasks, projects and settings for the ones in the backup. Either way, a copy of what you have now is saved first, and you can undo it.
        </p>
      )}
    </Dialog>
  )
}
