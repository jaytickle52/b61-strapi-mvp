export const dynamic = 'force-dynamic'
import type { NextRequest } from 'next/server'
import { alertChanged, appApi, familyApi, registerDevice, removeDevice } from '@/app-api/handler'

/** The school app's connection. See src/app-api/handler.ts. */
type Ctx = { params: Promise<{ path?: string[] }> }
const is = async ({ params }: Ctx, path: string) => (await params).path?.join('/') === path
/** The rest of the path under /family, or null for anywhere else. */
const familyPath = async ({ params }: Ctx) => {
  const [kind, ...rest] = (await params).path ?? []
  return kind === 'family' ? rest : null
}
const notHere = () => Response.json({ error: 'not_found' }, { status: 405, headers: { Allow: 'GET' } })

export async function GET(req: NextRequest, ctx: Ctx) {
  const mine = await familyPath(ctx)
  return mine ? familyApi(req, mine) : appApi(req, (await ctx.params).path ?? [])
}
export async function POST(req: NextRequest, ctx: Ctx) {
  const mine = await familyPath(ctx)
  if (mine) return familyApi(req, mine)
  if (await is(ctx, 'alert')) return alertChanged(req)
  return (await is(ctx, 'device')) ? registerDevice(req) : notHere()
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const mine = await familyPath(ctx)
  if (mine) return familyApi(req, mine)
  return (await is(ctx, 'device')) ? removeDevice(req) : notHere()
}
