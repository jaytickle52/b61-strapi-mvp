import type { NextRequest } from 'next/server'
import type { School } from '@/payload-types'
import { askConnect, TOKEN } from './ask-connect'
import { gradeName, linesHtml, ours, type Line } from './this-week'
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

/** What to answer: the status and body. Null for an address we don't have. */
export async function family(req: NextRequest, school: School, item: string): Promise<{ status: number; body: unknown } | null> {
  const path = PATHS[`${req.method} ${item}`]
  if (path === undefined) return null
  const got = await askConnect(req, school, `family/${school.sharedId}${path}`)
  if (!got.ok) return got.answer
  const { body } = got
  if (req.method === 'DELETE' || item === 'answer') return { status: 200, body: { ok: true } }
  if (item === 'code') return { status: 200, body: { ok: true, emailOff: body.emailOff === true } }
  if (item === 'sign-in') return TOKEN.test(body.token) ? { status: 200, body: { token: body.token } } : { status: 502, body: { error: 'later' } }
  const toDo = (body.toDo as ToDo[]).flatMap((t) => {
    const page = outside(t.page)
    return page
      ? [{ id: t.id, kind: t.kind, title: t.title, dueOn: t.dueOn, done: t.done, html: linesHtml(t.lines), children: t.children.map((c) => c.firstName), mine: t.mine, left: t.left, page, url: t.url ? outside(t.url) : null, answer: answerOf(t) }]
      : []
  })
  const children = ((body.children ?? []) as { firstName: string; grade: string }[]).map((c) => ({ firstName: c.firstName, grades: ours([c.grade]), grade: gradeName(c.grade) }))
  return { status: 200, body: { email: body.email, today: body.today, toDo, children } }
}

/** Null until Banner Connect sends all of it; the app then opens the page instead. */
const answerOf = (t: ToDo) =>
  t.family && t.words && t.spots && t.children.every((c) => c.id)
    ? { family: t.family, words: t.words, spots: t.spots, children: t.children.map((c) => ({ id: c.id!, firstName: c.firstName, yes: c.yes, signedBy: c.signedBy ?? null })) }
    : null
