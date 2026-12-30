import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { AppState } from 'react-native'
import { useFamily } from './family'
import type { Conversation, TeacherList } from './types'

/*
 * Private messages with this parent's children's teachers. Read again each
 * time and never saved on the phone.
 */

export type MessageTrouble = 'offline' | 'gone'
const EVERY = 15_000

/** Reads one address while its screen is showing, and again every little while. */
function useLive<T>(path: string) {
  const { call, signedIn } = useFamily()
  const [data, setData] = useState<T | null>(null)
  const [trouble, setTrouble] = useState<MessageTrouble | null>(null)
  const refresh = useCallback(async () => {
    if (!signedIn) return
    const a = await call('GET', path)
    setTrouble(a?.status === 200 ? null : a?.status === 404 ? 'gone' : 'offline')
    if (a?.status === 200) setData(a.body as T)
  }, [call, signedIn, path])
  useFocusEffect(
    useCallback(() => {
      refresh()
      const timer = setInterval(() => AppState.currentState !== 'background' && refresh(), EVERY)
      const sub = AppState.addEventListener('change', (now) => now === 'active' && refresh())
      return () => {
        clearInterval(timer)
        sub.remove()
      }
    }, [refresh]),
  )
  return { data, trouble, refresh }
}

export const useTeacherList = () => useLive<TeacherList>('/classes/messages')

export function useConversation(teacher: string) {
  const { call } = useFamily()
  const live = useLive<Conversation>(`/classes/messages?with=${encodeURIComponent(teacher)}`)
  const { refresh } = live
  return {
    ...live,
    /** Says what went wrong, or null. */
    send: async (body: string): Promise<string | null> => {
      const a = await call('POST', '/classes/messages', { to: teacher, body })
      if (a?.status === 200) await refresh()
      return a?.status === 200 ? null : a?.status === 404 ? 'You can’t write to this teacher anymore.' : a?.status === 429 ? 'That’s a lot of messages. Wait an hour, then try again.' : 'That didn’t go through. Check your signal or Wi-Fi, then try again.'
    },
  }
}
