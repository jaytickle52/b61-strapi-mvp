import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Font from 'expo-font'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { forgetSaved, useApi, type Loaded } from './api'
import { paletteFor, type Palette } from './color'
import type { SchoolConfig } from './types'

/* Which school this phone follows, and how the app looks for it. */

const KEY = 'school'

/** Banner 61's own look, used until a school is picked. */
const PLAIN = paletteFor({
  tone: 'light', primary: '#3f3b4c', secondary: '#ee5758', accent: '#c93a3b', paper: '#f6f5f7', background: '#ffffff', text: '#1d1b24',
  headingFont: '', bodyFont: '', uiFont: '',
})

type SchoolState = {
  /** False until the phone's saved choice has been read. */
  ready: boolean
  slug: string | null
  choose: (slug: string | null) => Promise<void>
  config: Loaded<SchoolConfig>
  colors: Palette
  /** The school's heading font once it has loaded; the phone's own font until then. */
  headingFont: string | undefined
}

const Context = createContext<SchoolState | null>(null)

/** The school's heading font, from the same Google families the website offers. */
function useHeadingFont(family: string | undefined) {
  const [loaded, setLoaded] = useState<string>()
  useEffect(() => {
    setLoaded(undefined)
    if (!family) return
    let live = true
    const id = family.toLowerCase().replace(/\s+/g, '-')
    const name = `${id}-700`
    Font.loadAsync({ [name]: `https://cdn.jsdelivr.net/fontsource/fonts/${id}@5/latin-700-normal.ttf` })
      .then(() => live && setLoaded(name))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [family])
  return loaded
}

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
  const theme = config.data?.theme
  const colors = useMemo(() => (theme ? paletteFor(theme) : PLAIN), [theme])
  const headingFont = useHeadingFont(theme?.headingFont)

  return <Context.Provider value={{ ready, slug, choose, config, colors, headingFont }}>{children}</Context.Provider>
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
