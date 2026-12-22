// ── My day: plan today, with estimates and an optional timeline ──
import { useMemo, useState } from 'react'
import { useStore } from '../store/context.js'
import { usePrefs, setPrefs } from '../prefs.js'
import { todayISO } from '../utils/dates.js'
import { ESTIMATES, formatMinutes, plannedFor, leftOver, capacity, suggestions, layoutBlocks, overlaps, toMin, toHHMM } from '../utils/plan.js'
import { PRIORITY_VARS } from '../utils/colors.js'
import { focusTaskDetail } from '../utils/focus.js'
import { Plus, X, Sun } from '../icons.jsx'
import { IconButton } from './ui/IconButton.jsx'
import { EmptyState } from './ui/EmptyState.jsx'
import { QuickAdd } from './QuickAdd.jsx'
import { toast } from '../toast.js'

const SLOT = 30 // minutes per timeline slot
const SLOT_PX = 28

export const PlanView = ({ quickAddRef }) => {
  const { state, dispatch, planTasks, updateTask, completeTask, uncompleteTask, undo } = useStore()
  const prefs = usePrefs()
  const today = todayISO()
  const [dragId, setDragId] = useState(null)
  const [overSlot, setOverSlot] = useState(null)

  const planned = useMemo(() => plannedFor(state.tasks, today).sort((a, b) => Number(a.completed) - Number(b.completed) || (a.block?.start ?? '99').localeCompare(b.block?.start ?? '99') || a.order - b.order), [state.tasks, today])
  const cap = capacity(planned, prefs.dayHours)
  const suggested = useMemo(() => suggestions(state.tasks, today), [state.tasks, today])
  const old = useMemo(() => leftOver(state.tasks, today), [state.tasks, today])
  const blocks = useMemo(() => layoutBlocks(planned.filter(t => !t.completed)), [planned])
  const clashes = overlaps(blocks)

  const dayStart = toMin(prefs.dayStart), dayEnd = Math.max(toMin(prefs.dayEnd), dayStart + 60)
  const slots = []
  for (let m = dayStart; m < dayEnd; m += SLOT) slots.push(m)
  const times = slots.map(toHHMM)

  const add = async (ids, label) => {
    await planTasks(ids, today)
    toast({ message: label, tone: 'success', action: { label: 'Undo', onClick: undo } })
  }
  const remove = async (t) => {
    await planTasks([t.id], null)
    toast({ message: `Took “${t.title}” out of My day.`, action: { label: 'Undo', onClick: undo } })
  }
  const schedule = async (t, start) => {
    await updateTask(t.id, { block: start ? { start } : null })
  }
  const open = (id, e) => { dispatch({ type: 'SELECT_TASK', id }); if (e?.detail === 0) focusTaskDetail() }

  const pct = Math.min(100, Math.round(cap.ratio * 100))

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="plan-head">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h1 style={{ color: 'var(--text-1)', fontWeight: 700, fontSize: '1.4rem' }}>My day</h1>
          <span style={{ color: 'var(--text-3)', fontSize: '.85rem' }}>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        </div>
        <div className="plan-capacity" role="group" aria-label="Planned time">
          <div className="plan-bar" role="meter" aria-label="Planned time" aria-valuemin={0} aria-valuemax={cap.available} aria-valuenow={Math.min(cap.minutes, cap.available)} aria-valuetext={`${formatMinutes(cap.minutes)} of ${formatMinutes(cap.available)} planned`} data-over={cap.over || undefined}>
            <span style={{ width: `${Math.max(pct, cap.minutes ? 2 : 0)}%` }} />
          </div>
          <p className="plan-cap-text" aria-live="polite">
            <strong>{formatMinutes(cap.minutes)}</strong> of {formatMinutes(cap.available)} planned
            {cap.unestimated > 0 && <> · {cap.unestimated} without an estimate</>}
            {cap.over && <span className="plan-over"> · Over by {formatMinutes(cap.minutes - cap.available)}. Move something to another day?</span>}
          </p>
          <label className="plan-hours">
            Available
            <select className="input-base" value={prefs.dayHours} onChange={e => setPrefs({ dayHours: Number(e.target.value) })}>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map(h => <option key={h} value={h}>{h} hours</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="plan-body">
        <div className="plan-main">
          {old.length > 0 && (
            <div className="plan-banner" role="region" aria-label="Unfinished from earlier days">
              <span>{old.length} unfinished task{old.length === 1 ? '' : 's'} from earlier day{old.length === 1 ? '' : 's'}.</span>
              <button type="button" className="btn btn-ghost" onClick={() => add(old.map(t => t.id), `Moved ${old.length} task${old.length === 1 ? '' : 's'} to today.`)}>Move to today</button>
              <button type="button" className="btn btn-ghost" onClick={async () => { await planTasks(old.map(t => t.id), null); toast({ message: 'Cleared them from your plan. They’re still in your lists.', action: { label: 'Undo', onClick: undo } }) }}>Clear</button>
            </div>
          )}

          <QuickAdd inputRef={quickAddRef} defaultPlannedFor={today} />

          <section aria-labelledby="plan-today">
            <h2 id="plan-today" className="group-label" style={{ marginTop: 8 }}>Planned for today</h2>
            {planned.length === 0 ? (
              <EmptyState icon={Sun} title="Nothing planned yet." compact>Add a task above, or pick from the suggestions.</EmptyState>
            ) : (
              <ul className="task-ul" aria-label="Planned for today">
                {planned.map(t => (
                  <li key={t.id} className="plan-row" data-done={t.completed || undefined} draggable={!t.completed}
                    onDragStart={e => { setDragId(t.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('taskId', t.id) }}
                    onDragEnd={() => { setDragId(null); setOverSlot(null) }}
                    style={{ borderLeftColor: PRIORITY_VARS[t.priority] }}>
                    <button type="button" className={`custom-checkbox ${t.completed ? 'checked' : ''}`}
                      aria-label={t.completed ? `Mark “${t.title}” incomplete` : `Complete “${t.title}”`} data-tooltip={t.completed ? 'Mark incomplete' : 'Mark complete'}
                      onClick={() => (t.completed ? uncompleteTask(t.id) : completeTask(t.id))}>
                      {t.completed && <svg aria-hidden="true" width="9" height="7" viewBox="0 0 10 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M1 4l3 3 5-6" /></svg>}
                    </button>
                    <button type="button" className="plan-title" onClick={e => open(t.id, e)}>{t.title || 'Untitled'}</button>
                    {!t.completed && (
                      <>
                        <select className="input-base plan-select" aria-label={`Estimate for “${t.title}”`} value={t.estimate ?? ''} onChange={e => updateTask(t.id, { estimate: e.target.value ? Number(e.target.value) : null })}>
                          <option value="">Estimate</option>
                          {ESTIMATES.map(m => <option key={m} value={m}>{formatMinutes(m)}</option>)}
                        </select>
                        {prefs.planTimeline && (
                          <select className="input-base plan-select" aria-label={`Start time for “${t.title}”`} value={t.block?.start ?? ''} onChange={e => schedule(t, e.target.value)}>
                            <option value="">Any time</option>
                            {times.map(x => <option key={x} value={x}>{x}</option>)}
                          </select>
                        )}
                      </>
                    )}
                    <IconButton label={`Remove “${t.title}” from My day`} tooltip="Remove from My day" icon={X} size={12} small onClick={() => remove(t)} tooltipAlign="end" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {suggested.length > 0 && (
            <section aria-labelledby="plan-suggested" style={{ marginTop: 18 }}>
              <div className="flex items-center gap-2">
                <h2 id="plan-suggested" className="group-label" style={{ flex: 1 }}>Suggestions</h2>
                {suggested.some(s => s.why === 'Overdue') && (
                  <button type="button" className="btn btn-ghost" style={{ fontSize: '.75rem', padding: '2px 8px' }}
                    onClick={() => { const ids = suggested.filter(s => s.why === 'Overdue').map(s => s.task.id); add(ids, `Added ${ids.length} overdue task${ids.length === 1 ? '' : 's'} to My day.`) }}>
                    Add all overdue
                  </button>
                )}
              </div>
              <ul className="task-ul" aria-label="Suggestions">
                {suggested.map(({ task: t, why }) => (
                  <li key={t.id} className="plan-row plan-suggestion">
                    <button type="button" className="plan-title" onClick={e => open(t.id, e)}>{t.title}</button>
                    <span className="plan-why" data-why={why}>{why}</span>
                    <IconButton label={`Add “${t.title}” to My day`} tooltip="Add to My day" icon={Plus} size={13} small onClick={() => add([t.id], `Added “${t.title}” to My day.`)} tooltipAlign="end" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {prefs.planTimeline && (
          <aside className="plan-timeline" aria-label="Timeline">
            <div className="flex items-center gap-2 mb-2">
              <h2 className="group-label" style={{ flex: 1, padding: 0 }}>Timeline</h2>
              <button type="button" className="btn btn-ghost" style={{ fontSize: '.72rem', padding: '2px 6px' }} onClick={() => setPrefs({ planTimeline: false })}>Hide</button>
            </div>
            {clashes.length > 0 && <p className="plan-over" role="status" style={{ fontSize: '.75rem', marginBottom: 6 }}>“{clashes[0][0].title}” overlaps “{clashes[0][1].title}”.</p>}
            <p className="sr-only">Drag a planned task onto a time, or choose a start time next to it.</p>
            <div className="tl" data-dragging={dragId ? true : undefined} style={{ height: slots.length * SLOT_PX }}>
              {slots.map((m, i) => (
                <div key={m} className="tl-slot" data-over={overSlot === m || undefined} style={{ top: i * SLOT_PX, height: SLOT_PX }}
                  onDragOver={e => { if (dragId) { e.preventDefault(); setOverSlot(m) } }}
                  onDragLeave={() => setOverSlot(s => (s === m ? null : s))}
                  onDrop={e => {
                    e.preventDefault(); setOverSlot(null)
                    const t = state.tasks.find(x => x.id === dragId); setDragId(null)
                    if (t) schedule(t, toHHMM(m))
                  }}>
                  {m % 60 === 0 && <span className="tl-hour">{toHHMM(m)}</span>}
                </div>
              ))}
              {blocks.filter(b => b.end > dayStart && b.start < dayEnd).map(b => (
                <button key={b.task.id} type="button" className="tl-block"
                  onClick={e => open(b.task.id, e)}
                  style={{
                    top: ((Math.max(b.start, dayStart) - dayStart) / SLOT) * SLOT_PX,
                    height: Math.max(SLOT_PX - 4, ((Math.min(b.end, dayEnd) - Math.max(b.start, dayStart)) / SLOT) * SLOT_PX - 3),
                    left: `calc(46px + (100% - 50px) * ${b.col / b.cols})`,
                    width: `calc((100% - 50px) / ${b.cols} - 3px)`,
                    borderLeftColor: PRIORITY_VARS[b.task.priority] === 'var(--text-3)' ? 'var(--accent)' : PRIORITY_VARS[b.task.priority],
                  }}>
                  <span className="tl-title">{b.task.title}</span>
                  <span className="tl-time">{toHHMM(b.start)}–{toHHMM(b.end)}</span>
                </button>
              ))}
            </div>
          </aside>
        )}
        {!prefs.planTimeline && (
          <button type="button" className="btn btn-ghost plan-show-tl" onClick={() => setPrefs({ planTimeline: true })}>Show timeline</button>
        )}
      </div>
    </div>
  )
}
