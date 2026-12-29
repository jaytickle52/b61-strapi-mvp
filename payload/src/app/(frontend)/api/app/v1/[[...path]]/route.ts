export const dynamic = 'force-dynamic'
import type { NextRequest } from 'next/server'
import { appApi } from '@/app-api/handler'

/** The school app's read-only connection. See src/app-api/handler.ts. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  return appApi(req, (await params).path ?? [])
}
