export const dynamic = 'force-dynamic'
import type { NextRequest } from 'next/server'
import { appApi, familyApi, registerDevice, removeDevice } from '@/app-api/handler'

/** The school app's connection. See src/app-api/handler.ts. */
type Ctx = { params: Promise<{ path?: string[] }> }
const isDevice = async ({ params }: Ctx) => (await params).path?.join('/') === 'device'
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
  return (await isDevice(ctx)) ? registerDevice(req) : notHere()
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const mine = await familyPath(ctx)
  if (mine) return familyApi(req, mine)
  return (await isDevice(ctx)) ? removeDevice(req) : notHere()
}
