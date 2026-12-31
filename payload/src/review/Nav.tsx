import { DefaultNav } from '@payloadcms/next/rsc'
import type { ComponentProps } from 'react'
import type { Payload } from 'payload'
import { headers } from 'next/headers'
import { cache } from 'react'
import { AnalyticsNavLink } from '@/analytics/NavLink'
import { selectedSchool } from '@/brand/school'
import { ReviewLinks } from './NavLinks'
import { reviewing } from './state'

/*
 * The left-hand menu. In Review a school's own people see three links and a
 * line on when the rest opens; everyone else sees the full menu. This only
 * tidies the menu: what someone may do is still decided by src/access.ts.
 */

const inReview = cache(async (payload: Payload, user: any) => reviewing(user, await selectedSchool({ payload, user, headers: await headers() } as any)))

export async function Nav(props: ComponentProps<typeof DefaultNav>) {
  if (!props.payload || !props.user || !(await inReview(props.payload, props.user))) return <DefaultNav {...props} />
  return (
    <div className="b61-review-nav">
      <DefaultNav {...props} visibleEntities={{ collections: [], globals: [] }} />
    </div>
  )
}

/** Under the menu: Analytics, or the review links while in Review. */
export async function NavExtras({ payload, user }: { payload: Payload; user: any }) {
  return user && (await inReview(payload, user)) ? <ReviewLinks /> : <AnalyticsNavLink />
}
