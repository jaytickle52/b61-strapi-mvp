import type { Payload } from 'payload'
import { idOf } from '@/access'
import { PageBarClient } from './PageBarClient'
import { type ReviewData, reviewing } from './state'

/** At the top of a page in the editor, for a school in Review: back, "This page looks good" and how to edit. */
export async function PageBar({ payload, user, data, id }: { payload: Payload; user: any; data?: any; id?: number | string }) {
  const page = id ?? data?.id
  const school = idOf(data?.school)
  if (!user || page == null || school == null) return null
  const doc = await payload.findByID({ collection: 'schools', id: school, depth: 0, overrideAccess: true, disableErrors: true })
  if (!doc || !reviewing(user, doc)) return null
  return <PageBarClient page={page} checked={Boolean((doc.review as ReviewData | null)?.checked?.[String(page)])} />
}
