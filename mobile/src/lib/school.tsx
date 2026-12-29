import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { forgetSaved, load, useApi, type Loaded } from './api'
import { schoolColors, type SchoolColors } from './color'
import { activeGrades, readFollow, withGrades, type Follow } from './follow'
import { alertsOff, alertsOn, type AlertResult } from './push'
import type { SchoolConfig } from './types'

/* Which school this phone follows, whose grades, and how the app looks for it. */

const KEY = 'follow'

/** A plain navy, until a school is opened. */
const PLAIN = '#1f3a5f'

type SchoolState = {
  /** False until the phone's saved choice has been read. */
  ready: boolean
  follow: Follow | null
  /** Tries a code from a school. Throws WrongCode, or anything else when there is no connection. */
  enter: (code: string) => Promise<SchoolConfig>
  /** The picked grades the school still offers. */
  grades: string[]
  setGrades: (grades: string[]) => void
  setAlerts: (on: boolean) => Promise<AlertResult | 'off'>
  config: Loaded<SchoolConfig>
  colors: SchoolColors
}

const Context = createContext<SchoolState | null>(null)

export function SchoolProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [follow, setFollow] = useState<Follow | null>(null)

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => setFollow(readFollow(saved)))
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const save = useCallback((next: Follow) => {
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
    setFollow(next)
  }, [])

  const code = follow?.code ?? null
  const config = useApi<SchoolConfig>(code ? '' : null, code)

  const reload = config.refresh
  const enter = useCallback(
    async (typed: string) => {
      const found = await load<SchoolConfig>('', typed)
      await forgetSaved().catch(() => {})
      // A new code for the same school keeps the grades and alerts; another school starts fresh, with alerts still on.
      const same = follow?.slug === found.slug
      save({ code: typed, slug: found.slug, grades: same ? follow.grades : [], alerts: follow?.alerts ?? false })
      // The same code again (the school's app was switched off, then on): nothing else would ask again.
      if (follow?.code === typed) await reload()
      return found
    },
    [follow, save, reload],
  )

  const offered = config.data?.grades
  const picks = follow?.grades
  const gradeKey = activeGrades(picks ?? [], offered).join()
  const grades = useMemo(() => (gradeKey ? gradeKey.split(',') : []), [gradeKey])
  const setGrades = useCallback((next: string[]) => follow && save({ ...follow, grades: next }), [follow, save])

  const setAlerts = useCallback(
    async (on: boolean): Promise<AlertResult | 'off'> => {
      if (!follow) return 'failed'
      if (!on) {
        if (!(await alertsOff())) return 'failed'
        save({ ...follow, alerts: false })
        return 'off'
      }
      const result = await alertsOn(follow.code, grades, true)
      if (result === 'on') save({ ...follow, alerts: true })
      return result
    },
    [follow, grades, save],
  )

  // Keeps the school's site up to date: a new school, new grades, or an address the phone changed.
  const alerts = follow?.alerts ?? false
  const known = Boolean(config.data)
  useEffect(() => {
    if (!alerts || !code || !known) return
    let done = false
    const tell = async () => {
      if (!done && (await alertsOn(code, grades, false)) !== 'failed') done = true
    }
    tell()
    // No signal just then: try again each time the app is opened, until it gets through.
    const sub = AppState.addEventListener('change', (now) => now === 'active' && tell())
    return () => {
      done = true
      sub.remove()
    }
  }, [alerts, code, known, grades])

  const picked = config.data?.theme.primary ?? PLAIN
  const colors = useMemo(() => schoolColors(picked), [picked])

  return <Context.Provider value={{ ready, follow, enter, grades, setGrades, setAlerts, config, colors }}>{children}</Context.Provider>
}

export function useSchool(): SchoolState {
  const value = useContext(Context)
  if (!value) throw new Error('useSchool needs SchoolProvider')
  return value
}

/** An address at the school, e.g. useSchoolApi('/news/open-house'). */
export function useSchoolApi<T>(path: string) {
  const { follow, config } = useSchool()
  const found = useApi<T>(follow ? path : null, follow?.code)
  // The code stopped working: have the whole app notice, not only this list.
  const stopped = found.problem === 'code' && config.problem !== 'code'
  const { refresh } = config
  useEffect(() => {
    if (stopped) refresh()
  }, [stopped, refresh])
  return found
}

/** A list, narrowed to the picked grades (whole-school items always included). */
export function useGradeApi<T>(path: string) {
  const { grades } = useSchool()
  return useSchoolApi<T>(withGrades(path, grades))
}
