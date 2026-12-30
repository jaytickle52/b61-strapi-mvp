import type { NextRequest } from 'next/server'
import type { School } from '@/payload-types'
import { bannerConnect } from './this-week'

/** What proves a parent signed in on this phone. Banner Connect gives it out and checks it. */
export const TOKEN = /^[0-9a-f]{64}$/

type Answer = { status: number; body: unknown }

/**
 * Passes a signed-in parent's question on to Banner Connect with the school's
 * code, and keeps nothing. `answer` is what to tell the phone when it didn't work.
 */
export async function askConnect(req: NextRequest, school: School, path: string): Promise<{ ok: true; body: any } | { ok: false; answer: Answer }> {
  const no = (status: number, body: unknown) => ({ ok: false as const, answer: { status, body } })
  if (!school.sharedId) return no(409, { error: 'off' })
  const token = req.headers.get('x-family-token') ?? ''
  const typed = req.method === 'GET' ? undefined : (await req.text().catch(() => '')).slice(0, 8000) || undefined
  let res: Response
  let body: any
  try {
    res = await fetch(`${bannerConnect()}/api/app/${path}`, {
      method: req.method,
      headers: { Authorization: `School ${school.appCode}`, 'Content-Type': 'application/json', ...(TOKEN.test(token) ? { 'X-Family-Token': token } : {}) },
      body: typed,
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    })
    body = await res.json()
  } catch (err) {
    console.error(`${path.split('/')[0]}:`, err instanceof Error ? err.name : 'no answer')
    return no(502, { error: 'later' })
  }
  // Not set up there, or set up with an older code. Not our own 401, which tells the app its school code is wrong.
  if (res.status === 401) return no(409, { error: 'off' })
  if (res.status >= 500) return no(502, { error: 'later' })
  if (!res.ok) return no(res.status, { error: String(body?.error ?? 'later'), ...(typeof body?.message === 'string' ? { message: body.message } : {}) })
  return { ok: true, body }
}
