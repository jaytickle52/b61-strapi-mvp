import type { NextRequest } from 'next/server'
import type { School } from '@/payload-types'
import { askConnect } from './ask-connect'
import { gradeName, linesHtml, type Line } from './this-week'
import { outside } from './urls'

/*
 * Classes: photos and a few words from a teacher to one class's families, and
 * what parents say back. It all lives in Banner Connect (src/lib/classes in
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
  author: string
  at: string
  /** Each address works for an hour or two. */
  files: { id: string; name: string; photo: boolean; url: string }[]
  faces: { id: string; emoji: string; label: string; count: number }[]
  mine: string | null
  comments: { id: string; name: string; body: string; at: string; mine: boolean }[]
}

const PATHS: Record<string, string> = { 'GET ': '', 'POST react': '/react', 'POST comment': '/comment', 'DELETE comment': '/comment' }

/** What to answer: the status and body. Null for an address we don't have. */
export async function classes(req: NextRequest, school: School, item: string): Promise<{ status: number; body: unknown } | null> {
  const path = PATHS[`${req.method} ${item}`]
  if (path === undefined) return null
  const before = req.nextUrl.searchParams.get('before')
  const got = await askConnect(req, school, `classes/${school.sharedId}${path}${before ? `?before=${encodeURIComponent(before)}` : ''}`)
  if (!got.ok) {
    // Before anyone signs in, a school without classes is an answer, not a problem.
    const none = !item && got.answer.status === 409 && !req.headers.get('x-family-token')
    return none ? { status: 200, body: { on: false, teach: null } } : got.answer
  }
  const { body } = got
  if (item) return { status: 200, body: { ok: true } }
  if (!body.posts) return { status: 200, body: { on: body.on === true, teach: outside(String(body.teach ?? '')) } }
  return {
    status: 200,
    body: {
      timezone: body.timezone,
      children: (body.children as Child[]).map((c) => ({ id: c.id, firstName: c.firstName, grade: gradeName(c.grade), classes: c.classes })),
      classes: (body.classes as Class[]).map((c) => ({ id: c.id, name: c.name, teachers: c.teachers })),
      more: body.more === true,
      posts: (body.posts as Post[]).map((p) => ({
        id: p.id,
        classId: p.classId,
        title: p.title,
        html: linesHtml(p.lines),
        commentsOn: p.commentsOn,
        author: p.author,
        at: p.at,
        files: p.files.flatMap((f) => {
          const url = outside(f.url)
          return url ? [{ id: f.id, name: f.name, photo: f.photo, url }] : []
        }),
        faces: p.faces.map((f) => ({ id: f.id, emoji: f.emoji, label: f.label, count: f.count })),
        mine: p.mine,
        comments: p.comments.map((c) => ({ id: c.id, name: c.name, body: c.body, at: c.at, mine: c.mine })),
      })),
    },
  }
}
