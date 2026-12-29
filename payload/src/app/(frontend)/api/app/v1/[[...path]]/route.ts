export const dynamic = 'force-dynamic'
import type { NextRequest } from 'next/server'
import { appApi, registerDevice, removeDevice } from '@/app-api/handler'

/** The school app's connection. See src/app-api/handler.ts. */
type Ctx = { params: Promise<{ path?: string[] }> }
const isDevice = async ({ params }: Ctx) => (await params).path?.join('/') === 'device'
const notHere = () => Response.json({ error: 'not_found' }, { status: 405, headers: { Allow: 'GET' } })

export async function GET(req: NextRequest, { params }: Ctx) {
  return appApi(req, (await params).path ?? [])
}
export async function POST(req: NextRequest, ctx: Ctx) {
  return (await isDevice(ctx)) ? registerDevice(req) : notHere()
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  return (await isDevice(ctx)) ? removeDevice(req) : notHere()
}
