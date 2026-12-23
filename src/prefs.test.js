import { describe, it, expect } from 'vitest'
import { DEFAULT_PREFS, cleanPrefs, getPrefs, setPrefs } from './prefs.js'

describe('settings', () => {
  it('keeps every default, and drops what isn’t a setting or has the wrong type', () => {
    expect(cleanPrefs(DEFAULT_PREFS)).toEqual(DEFAULT_PREFS)
    expect(cleanPrefs({ theme: 'nope', density: 'huge', weekStart: 3, pomoWork: -1, dayStart: '99:00', timers: 'yes', other: 1 })).toEqual({})
    expect(cleanPrefs({ theme: 'nord', weekStart: 1, dayEnd: '20:30' })).toEqual({ theme: 'nord', weekStart: 1, dayEnd: '20:30' })
    expect(cleanPrefs('nonsense')).toEqual({})
  })

  it('a change here keeps what another tab saved', () => {
    setPrefs({ timers: true })
    localStorage.setItem('todos-prefs', JSON.stringify({ ...getPrefs(), weekStart: 1 }))
    setPrefs({ timers: false })
    expect(getPrefs()).toMatchObject({ weekStart: 1, timers: false })
  })
})
