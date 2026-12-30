import type { NextRequest } from 'next/server'
import type { School } from '@/payload-types'
import { gradeOptions } from '@/school/grades'
import { bannerConnect, linesHtml, ours, type Line } from './this-week'
import { outside } from './urls'

/*
 * A signed-in parent's To Do: permission slips, sign-ups and the rest. It all
 * lives in Banner Connect (src/lib/needed in jaytickle52/banner-connect-app);
 * we pass the app's question on with the school's code and keep nothing. The
 * parent signs in with a code emailed to the address the school has for them,
 * and answers in the app. `page` is their private page on the web, for phones
 * with an older copy of the app.
 */

type ToDo = {
  id: string
  kind: 'do' | 'sign' | 'signup'
  title: string
  url: string | null
  dueOn: string
  done: boolean
  lines: Line[]
  children: { id?: string; firstName: string; yes: boolean | null; signedBy?: string | null }[]
  mine: string[]
  left: number
  page: string
  /** Whose it is, the words that were on the screen, and each spot: what an answer needs. */
  family?: string
  words?: string
  spots?: { id: string; label: string; left: number; mine: boolean }[]
}

const PATHS: Record<string, string> = { 'GET ': '', 'DELETE ': '', 'POST code': '/code', 'POST sign-in': '/sign-in', 'POST answer': '/answer' }
const TOKEN = /^[0-9a-f]{64}$/

/** What to answer: the status and body. Null for an address we don't have. */
export async function family(req: NextRequest, school: School, item: string): Promise<{ status: number; body: unknown } | null> {
  const path = PATHS[`${req.method} ${item}`]
  if (path === undefined) return null
  if (!school.sharedId) return { status: 409, body: { error: 'off' } }
  const token = req.headers.get('x-family-token') ?? ''
  const typed = req.method === 'POST' ? (await req.text().catch(() => '')).slice(0, 2000) : undefined
  let res: Response
  let body: any
  try {
    res = await fetch(`${bannerConnect()}/api/app/family/${school.sharedId}${path}`, {
      method: req.method,
      headers: { Authorization: `School ${school.appCode}`, 'Content-Type': 'application/json', ...(TOKEN.test(token) ? { 'X-Family-Token': token } : {}) },
      body: typed,
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    body = await res.json()
  } catch (err) {
    console.error('family:', err instanceof Error ? err.name : 'no answer')
    return { status: 502, body: { error: 'later' } }
  }
  // Not set up there, or set up with an older code. Not our own 401, which tells the app its school code is wrong.
  if (res.status === 401) return { status: 409, body: { error: 'off' } }
  if (res.status >= 500) return { status: 502, body: { error: 'later' } }
  if (!res.ok) return { status: res.status, body: { error: String(body?.error ?? 'later'), ...(typeof body?.message === 'string' ? { message: body.message } : {}) } }
  if (req.method === 'DELETE' || item === 'answer') return { status: 200, body: { ok: true } }
  if (item === 'code') return { status: 200, body: { ok: true, emailOff: body.emailOff === true } }
  if (item === 'sign-in') return TOKEN.test(body.token) ? { status: 200, body: { token: body.token } } : { status: 502, body: { error: 'later' } }
  const toDo = (body.toDo as ToDo[]).flatMap((t) => {
    const page = outside(t.page)
    return page
      ? [{ id: t.id, kind: t.kind, title: t.title, dueOn: t.dueOn, done: t.done, html: linesHtml(t.lines), children: t.children.map((c) => c.firstName), mine: t.mine, left: t.left, page, url: t.url ? outside(t.url) : null, answer: answerOf(t) }]
      : []
  })
  const children = ((body.children ?? []) as { firstName: string; grade: string }[]).map((c) => {
    const grades = ours([c.grade])
    // Banner Connect has one grade before Kindergarten; we have two.
    return { firstName: c.firstName, grades, grade: c.grade === 'PK' ? 'Pre-K' : (gradeOptions(grades)[0]?.label ?? null) }
  })
  return { status: 200, body: { email: body.email, today: body.today, toDo, children } }
}

/** Null until Banner Connect sends all of it; the app then opens the page instead. */
const answerOf = (t: ToDo) =>
  t.family && t.words && t.spots && t.children.every((c) => c.id)
    ? { family: t.family, words: t.words, spots: t.spots, children: t.children.map((c) => ({ id: c.id!, firstName: c.firstName, yes: c.yes, signedBy: c.signedBy ?? null })) }
    : null
