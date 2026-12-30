export const dynamic = 'force-dynamic'
import type { NextRequest } from 'next/server'
import { alertChanged, appApi, isParents, parentApi, registerDevice, removeDevice } from '@/app-api/handler'

/** The school app's connection. See src/app-api/handler.ts. */
type Ctx = { params: Promise<{ path?: string[] }> }
const is = async ({ params }: Ctx, path: string) => (await params).path?.join('/') === path
/** The answer for a signed-in parent's part, or null for any other address. */
const parents = async (req: NextRequest, { params }: Ctx) => {
  const [kind, ...rest] = (await params).path ?? []
  return isParents(kind) ? parentApi(req, kind, rest) : null
}
const notHere = () => Response.json({ error: 'not_found' }, { status: 405, headers: { Allow: 'GET' } })

export async function GET(req: NextRequest, ctx: Ctx) {
  return (await parents(req, ctx)) ?? appApi(req, (await ctx.params).path ?? [])
}
export async function POST(req: NextRequest, ctx: Ctx) {
  const mine = await parents(req, ctx)
  if (mine) return mine
  if (await is(ctx, 'alert')) return alertChanged(req)
  return (await is(ctx, 'device')) ? registerDevice(req) : notHere()
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const mine = await parents(req, ctx)
  if (mine) return mine
  return (await is(ctx, 'device')) ? removeDevice(req) : notHere()
}
