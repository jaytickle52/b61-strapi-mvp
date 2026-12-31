import type { NextRequest } from 'next/server'
import type { School } from '@/payload-types'
import { askConnect } from './ask-connect'
import { classEvents } from './calendar'
import { gradeName, linesHtml, type Line } from './this-week'
import { outside } from './urls'

/*
 * Classes: photos, a few words and homework from a teacher to one class's
 * families, what parents say back, and private messages with a teacher. It all lives in Banner Connect (src/lib/classes in
 * jaytickle52/banner-connect-app), which decides which classes a parent sees.
 * We pass it on and keep nothing: it has children's names and photos in it.
 */

type Child = { id: string; firstName: string; grade: string; classes: string[] }
type Class = { id: string; name: string; teachers: string[] }
type Post = {
  id: string
  classId: string
  title: string
  lines: Line[]
  commentsOn: boolean
  /** The day it's due, for homework. */
  due?: string | null
  author: string
  at: string
  /** Each address works for an hour or two. */
  files: { id: string; name: string; photo: boolean; url: string }[]
  faces: { id: string; emoji: string; label: string; count: number }[]
  mine: string | null
  comments: { id: string; name: string; body: string; at: string; mine: boolean }[]
}

/** `sheet` is one day of a class's weekly sheet, where each line is one of its `items`. */
type Homework = Pick<Post, 'id' | 'classId' | 'title' | 'lines' | 'due' | 'author' | 'files'> & { sheet?: boolean; items?: number }
type Said = { body: string; at: string; mine: boolean }
type Teacher = { id: string; name: string; classes: string[]; canWrite: boolean; unread: number; last: Said | null }
type Message = Said & { id: string; name: string }

const safeFiles = (files: Post['files']) =>
  files.flatMap((f) => {
    const url = outside(f.url)
    return url ? [{ id: f.id, name: f.name, photo: f.photo, url }] : []
  })

const PATHS: Record<string, string> = { 'GET ': '', 'POST react': '/react', 'POST comment': '/comment', 'DELETE comment': '/comment', 'GET events': '/events', 'GET messages': '/messages', 'POST messages': '/messages' }
/** The one question each address can carry. */
const ASKS: Record<string, string> = { '': 'before', messages: 'with' }

/** What to answer: the status and body. Null for an address we don't have. */
export async function classes(req: NextRequest, school: School, item: string): Promise<{ status: number; body: unknown } | null> {
  const path = PATHS[`${req.method} ${item}`]
  if (path === undefined) return null
  const ask = req.method === 'GET' ? ASKS[item] : undefined
  const asked = ask ? req.nextUrl.searchParams.get(ask) : null
  const got = await askConnect(req, school, `classes/${school.sharedId}${path}${asked ? `?${ask}=${encodeURIComponent(asked)}` : ''}`)
  if (!got.ok) {
    // Before anyone signs in, a school without classes is an answer, not a problem.
    const none = !item && got.answer.status === 409 && !req.headers.get('x-family-token')
    return none ? { status: 200, body: { on: false, teach: null } } : got.answer
  }
  const { body } = got
  if (item === 'messages' && req.method === 'GET') return { status: 200, body: messages(body) }
  if (item === 'events') return { status: 200, body: classEvents(body) }
  if (item) return { status: 200, body: { ok: true } }
  if (!body.posts) return { status: 200, body: { on: body.on === true, teach: outside(String(body.teach ?? '')) } }
  return {
    status: 200,
    body: {
      timezone: body.timezone,
      children: (body.children as Child[]).map((c) => ({ id: c.id, firstName: c.firstName, grade: gradeName(c.grade), classes: c.classes })),
      classes: (body.classes as Class[]).map((c) => ({ id: c.id, name: c.name, teachers: c.teachers })),
      messages: { on: body.messages?.on === true, unread: Number(body.messages?.unread) || 0 },
      homework: ((body.homework ?? []) as Homework[]).map((h) => ({ id: h.id, classId: h.classId, title: h.title, html: linesHtml(h.lines), due: h.due, author: h.author, files: safeFiles(h.files), sheet: h.sheet === true, items: Number(h.items) || 1 })),
      more: body.more === true,
      posts: (body.posts as Post[]).map((p) => ({
        id: p.id,
        classId: p.classId,
        title: p.title,
        html: linesHtml(p.lines),
        commentsOn: p.commentsOn,
        due: p.due ?? null,
        author: p.author,
        at: p.at,
        files: safeFiles(p.files),
        faces: p.faces.map((f) => ({ id: f.id, emoji: f.emoji, label: f.label, count: f.count })),
        mine: p.mine,
        comments: p.comments.map((c) => ({ id: c.id, name: c.name, body: c.body, at: c.at, mine: c.mine })),
      })),
    },
  }
}

const said = (m: Said) => ({ body: m.body, at: m.at, mine: m.mine })

/** Their teachers with the newest thing said to each, or one whole conversation. */
function messages(body: any) {
  if (body.teachers)
    return {
      timezone: body.timezone,
      teachers: (body.teachers as Teacher[]).map((t) => ({ id: t.id, name: t.name, classes: t.classes, canWrite: t.canWrite, unread: t.unread, last: t.last && said(t.last) })),
    }
  return {
    timezone: body.timezone,
    teacher: { id: body.teacher.id, name: body.teacher.name, classes: body.teacher.classes },
    canWrite: body.canWrite === true,
    messages: (body.messages as Message[]).map((m) => ({ id: m.id, name: m.name, ...said(m) })),
  }
}
