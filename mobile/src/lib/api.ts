import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

/** Where the app reads from. EXPO_PUBLIC_API_URL points a test copy somewhere else. */
export const API = `${(process.env.EXPO_PUBLIC_API_URL || 'https://websites.banner61.com').replace(/\/$/, '')}/api/app/v1`

const SAVED = 'saved:'
const TIMEOUT = 12_000

export type Problem = 'offline' | 'missing'
class Missing extends Error {}

export async function load<T>(path: string): Promise<T> {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), TIMEOUT)
  try {
    const res = await fetch(API + path, { signal: stop.signal })
    if (res.status === 404) throw new Missing()
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

export type Loaded<T> = {
  data: T | null
  /** Set when the last try failed. `data` may still hold the copy from last time. */
  problem: Problem | null
  loading: boolean
  refresh: () => Promise<void>
}

/**
 * One address on the school's connection. Shows the copy saved on the phone at
 * once (so the app opens with no signal), then the latest. Asks again when the
 * app comes back to the front.
 */
export function useApi<T>(path: string | null): Loaded<T> {
  const [state, setState] = useState<{ path: string | null; data: T | null; problem: Problem | null; loading: boolean }>({
    path,
    data: null,
    problem: null,
    loading: path !== null,
  })
  const wanted = useRef(path)
  wanted.current = path

  const refresh = useCallback(async () => {
    if (path === null) return
    const mine = () => wanted.current === path
    try {
      const data = await load<T>(path)
      if (mine()) {
        setState({ path, data, problem: null, loading: false })
        AsyncStorage.setItem(SAVED + path, JSON.stringify(data)).catch(() => {})
      }
    } catch (e) {
      if (!mine()) return
      const missing = e instanceof Missing
      // Taken down on the website: drop the saved copy too.
      if (missing) AsyncStorage.removeItem(SAVED + path).catch(() => {})
      setState((s) => ({ path, data: missing || s.path !== path ? null : s.data, problem: missing ? 'missing' : 'offline', loading: false }))
    }
  }, [path])

  useEffect(() => {
    setState({ path, data: null, problem: null, loading: path !== null })
    if (path === null) return
    let live = true
    AsyncStorage.getItem(SAVED + path)
      .then((saved) => {
        if (live && saved) {
          const data = JSON.parse(saved) as T
          setState((s) => (s.path === path && s.data === null ? { ...s, data } : s))
        }
      })
      .catch(() => {})
      .finally(() => live && refresh())
    const sub = AppState.addEventListener('change', (now) => now === 'active' && refresh())
    return () => {
      live = false
      sub.remove()
    }
  }, [path, refresh])

  // The first render after `path` changes still holds the old address's data.
  const current = state.path === path ? state : { data: null, problem: null, loading: path !== null }
  return { data: current.data, problem: current.problem, loading: current.loading, refresh }
}

/** Clears every saved copy, when someone changes school. */
export async function forgetSaved() {
  const keys = await AsyncStorage.getAllKeys()
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(SAVED)))
}
