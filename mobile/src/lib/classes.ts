import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { useFamily, type Answer } from './family'
import { joined, withFace } from './posts'
import type { ClassFeed, ClassPost } from './types'

/*
 * What teachers posted to this parent's children's classes. It has children's
 * names and photos in it, so it's read again each time and never saved.
 */

/** Photo addresses stop working after an hour, so older posts are let go before then. */
const KEEP = 45 * 60_000
const FAILED = 'That didn’t go through. Check your signal or Wi-Fi, then try again.'

const said = (a: Answer | null): string | null =>
  a?.status === 200 ? null : a?.status === 404 ? 'This post isn’t open for that anymore.' : a?.status === 429 ? 'That’s a lot of comments. Wait an hour, then try again.' : FAILED

export function useClasses() {
  const { call, signedIn } = useFamily()
  const [feed, setFeed] = useState<ClassFeed | null>(null)
  const [trouble, setTrouble] = useState<'offline' | 'off' | null>(null)
  const since = useRef(0)
  /** Counts up with every tap, so a slower answer can't undo a newer one. */
  const taps = useRef(0)

  useEffect(() => {
    if (!signedIn) {
      setFeed(null)
      setTrouble(null)
    }
  }, [signedIn])

  const refresh = useCallback(async () => {
    if (!signedIn) return
    const tap = taps.current
    const a = await call('GET', '/classes')
    if (tap !== taps.current) return
    setTrouble(a?.status === 200 ? null : a?.status === 409 || a?.status === 401 ? 'off' : 'offline')
    if (a?.status !== 200) return
    const keep = Date.now() - since.current < KEEP
    if (!keep) since.current = Date.now()
    setFeed((old) => joined(a.body as ClassFeed, keep ? old : null))
  }, [call, signedIn])

  useFocusEffect(
    useCallback(() => {
      refresh()
      const sub = AppState.addEventListener('change', (now) => now === 'active' && refresh())
      return () => sub.remove()
    }, [refresh]),
  )

  const put = useCallback((id: string, change: (p: ClassPost) => ClassPost) => setFeed((f) => f && { ...f, posts: f.posts.map((p) => (p.id === id ? change(p) : p)) }), [])

  /** One post as the school has it now: `before` counts back from just after it. */
  const reread = useCallback(
    async (p: ClassPost) => {
      const tap = taps.current
      const a = await call('GET', `/classes?before=${encodeURIComponent(new Date(Date.parse(p.at) + 1).toISOString())}`)
      const now = (a?.status === 200 ? (a.body as ClassFeed) : null)?.posts.find((x) => x.id === p.id)
      if (now && tap === taps.current) put(p.id, () => now)
    },
    [call, put],
  )

  return {
    feed,
    trouble,
    refresh,
    /** False when it couldn't load. */
    older: async () => {
      const last = feed?.posts[feed.posts.length - 1]
      if (!last) return true
      const a = await call('GET', `/classes?before=${encodeURIComponent(last.at)}`)
      if (a?.status !== 200) return false
      const next = a.body as ClassFeed
      setFeed((f) => f && { ...f, more: next.more, posts: [...f.posts, ...next.posts.filter((p) => !f.posts.some((x) => x.id === p.id))] })
      return true
    },
    /** These say what went wrong, or null. */
    react: async (p: ClassPost, face: string | null) => {
      const tap = ++taps.current
      put(p.id, (x) => withFace(x, face))
      const wrong = said(await call('POST', '/classes/react', { post: p.id, face }))
      if (wrong && tap === taps.current) put(p.id, (x) => withFace(x, p.mine))
      return wrong
    },
    comment: async (p: ClassPost, body: string) => {
      const wrong = said(await call('POST', '/classes/comment', { post: p.id, body }))
      if (!wrong) await reread(p)
      return wrong
    },
    takeBack: async (p: ClassPost, id: string) => {
      const wrong = said(await call('DELETE', '/classes/comment', { comment: id }))
      if (!wrong) put(p.id, (x) => ({ ...x, comments: x.comments.filter((c) => c.id !== id) }))
      return wrong
    },
  }
}
export type Classes = ReturnType<typeof useClasses>
