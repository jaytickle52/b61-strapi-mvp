import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import { API } from './api'
import { readSession, type Session } from './session'
import { useSchool } from './school'
import type { FamilyToDo, Said, ToDo } from './types'

/*
 * The parent signed in on this phone, and their To Do. Only the sign-in is
 * kept, in the phone's keychain. The list has children's names in it, so it's
 * read again each time instead of being saved.
 */

const KEY = 'family'
// Browsers have no keychain. The web copy is only for testing.
const box = Platform.OS === 'web'
  ? { get: () => AsyncStorage.getItem(KEY), set: (v: string) => AsyncStorage.setItem(KEY, v), clear: () => AsyncStorage.removeItem(KEY) }
  : { get: () => SecureStore.getItemAsync(KEY), set: (v: string) => SecureStore.setItemAsync(KEY, v), clear: () => SecureStore.deleteItemAsync(KEY) }

export type Trouble = 'offline' | 'off' | 'too_many' | 'email' | 'wrong_code'

export type Answer = { status: number; body: any }
async function ask(code: string, method: string, path: string, more: { token?: string; body?: object } = {}): Promise<Answer | null> {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 12_000)
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      signal: stop.signal,
      headers: { Authorization: `School ${code}`, ...(more.token ? { 'X-Family-Token': more.token } : {}), ...(more.body ? { 'Content-Type': 'application/json' } : {}) },
      body: more.body && JSON.stringify(more.body),
    })
    return { status: res.status, body: await res.json() }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const troubleOf = (a: Answer | null): Trouble | null =>
  !a || a.status >= 500 ? 'offline' : a.status === 409 || a.status === 401 ? 'off' : a.status === 429 ? 'too_many' : a.status >= 400 ? (a.body?.error === 'email' ? 'email' : 'wrong_code') : null

type FamilyState = {
  /** False until the keychain has been read. */
  ready: boolean
  signedIn: boolean
  data: FamilyToDo | null
  trouble: Trouble | null
  refresh: () => Promise<void>
  sendCode: (email: string) => Promise<{ trouble: Trouble | null; emailOff: boolean }>
  signIn: (email: string, code: string) => Promise<Trouble | null>
  signOut: () => Promise<void>
  /** Saves an answer and reads the list again. Null when it worked, or a sentence to show. */
  answer: (t: ToDo, said: Said) => Promise<string | null>
  /** Asks for something else only this parent can see. Null with no connection, or once they're signed out. */
  call: (method: string, path: string, body?: object) => Promise<Answer | null>
}
const Context = createContext<FamilyState | null>(null)

export function FamilyProvider({ children }: { children: ReactNode }) {
  const { follow, ready: known } = useSchool()
  const [saved, setSaved] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [data, setData] = useState<FamilyToDo | null>(null)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const code = follow?.code
  // Signed in at one school means nothing at another.
  const token = saved && follow && saved.slug === follow.slug ? saved.token : null
  const wanted = useRef(token)
  wanted.current = token

  useEffect(() => {
    box.get().then((v) => setSaved(readSession(v))).catch(() => {}).finally(() => setReady(true))
  }, [])

  const forget = useCallback(async () => {
    setSaved(null)
    setData(null)
    setTrouble(null)
    await box.clear().catch(() => {})
  }, [])

  const call = useCallback(
    async (method: string, path: string, body?: object) => {
      if (!code || !token) return null
      const a = await ask(code, method, path, { token, body })
      if (wanted.current !== token) return null
      if (a?.status !== 403) return a
      await forget()
      return null
    },
    [code, token, forget],
  )

  const refresh = useCallback(async () => {
    if (!token) return
    const a = await call('GET', '/family')
    if (wanted.current !== token) return
    setTrouble(troubleOf(a))
    if (a?.status === 200) setData(a.body as FamilyToDo)
  }, [call, token])

  useEffect(() => {
    setData(null)
    setTrouble(null)
    if (!token) return
    refresh()
    const sub = AppState.addEventListener('change', (now) => now === 'active' && refresh())
    return () => sub.remove()
  }, [token, refresh])

  const value = useMemo<FamilyState>(
    () => ({
      ready: ready && known,
      signedIn: Boolean(token),
      data,
      trouble,
      refresh,
      sendCode: async (email) => {
        const a = await ask(code!, 'POST', '/family/code', { body: { email } })
        return { trouble: troubleOf(a), emailOff: a?.body?.emailOff === true }
      },
      signIn: async (email, typed) => {
        const a = await ask(code!, 'POST', '/family/sign-in', { body: { email, code: typed } })
        const wrong = troubleOf(a)
        if (wrong) return wrong
        const session = { slug: follow!.slug, token: String(a!.body.token) }
        await box.set(JSON.stringify(session)).catch(() => {})
        setSaved(session)
        return null
      },
      answer: async (t, said) => {
        const a = await ask(code!, 'POST', '/family/answer', { token: token!, body: { family: t.answer!.family, id: t.id, said } })
        // Also when it failed: a spot that was just taken should show as taken.
        if (a) await refresh()
        if (a?.status === 200) return null
        return a?.status === 422 && a.body?.message ? String(a.body.message) : 'That didn’t go through. Check your signal or Wi-Fi, then try again.'
      },
      call,
      signOut: async () => {
        if (code && token) ask(code, 'DELETE', '/family', { token })
        await forget()
      },
    }),
    [ready, known, token, data, trouble, refresh, call, code, follow, forget],
  )
  return <Context.Provider value={value}>{children}</Context.Provider>
}

export function useFamily(): FamilyState {
  const value = useContext(Context)
  if (!value) throw new Error('useFamily needs FamilyProvider')
  return value
}
