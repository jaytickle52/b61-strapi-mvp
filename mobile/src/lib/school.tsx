import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { forgetSaved, useApi, type Loaded } from './api'
import { schoolColors, type SchoolColors } from './color'
import type { SchoolConfig } from './types'

/* Which school this phone follows, and how the app looks for it. */

const KEY = 'school'

/** A plain navy, until a school is picked. */
const PLAIN = '#1f3a5f'

type SchoolState = {
  /** False until the phone's saved choice has been read. */
  ready: boolean
  slug: string | null
  choose: (slug: string | null) => Promise<void>
  config: Loaded<SchoolConfig>
  colors: SchoolColors
}

const Context = createContext<SchoolState | null>(null)

export function SchoolProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [slug, setSlug] = useState<string | null>(null)

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(setSlug)
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const choose = useCallback(async (next: string | null) => {
    await forgetSaved().catch(() => {})
    await (next ? AsyncStorage.setItem(KEY, next) : AsyncStorage.removeItem(KEY)).catch(() => {})
    setSlug(next)
    setReady(true)
  }, [])

  const config = useApi<SchoolConfig>(slug ? `/${encodeURIComponent(slug)}` : null)
  const picked = config.data?.theme.primary ?? PLAIN
  const colors = useMemo(() => schoolColors(picked), [picked])

  return <Context.Provider value={{ ready, slug, choose, config, colors }}>{children}</Context.Provider>
}

export function useSchool(): SchoolState {
  const value = useContext(Context)
  if (!value) throw new Error('useSchool needs SchoolProvider')
  return value
}

/** An address at the chosen school, e.g. useSchoolApi('/news'). */
export function useSchoolApi<T>(path: string) {
  const { slug } = useSchool()
  return useApi<T>(slug ? `/${encodeURIComponent(slug)}${path}` : null)
}
