import type { AdminViewServerProps } from 'payload'
import { Gutter } from '@payloadcms/ui'
import { DashboardAnalytics } from '@/analytics/DashboardAnalytics'
import { isB61Admin } from '@/access'
import { ReviewScreen } from '@/review/ReviewScreen'
import { finishBy, type ReviewData, reviewing, reviewPages } from '@/review/state'
import { twoFactorPending } from '@/users/two-factor-rules'
import { selectedSchool } from './school'
import { Welcome } from './Welcome'

/*
 * The admin dashboard: the welcome, then the school's website numbers. It
 * replaces Payload's own, whose collection cards repeated the left menu.
 * A school in Review gets the review screen instead (src/review). Banner 61
 * can look at that screen with ?view=school.
 */
export async function Dashboard({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req, cookies } = initPageResult
  if (!req.user || twoFactorPending(req.user)) return null
  const school = await selectedSchool(req, cookies)
  const looking = isB61Admin(req.user) && school?.setupStage === 'review'
  const preview = looking && searchParams?.view === 'school'
  if (school && (preview || reviewing(req.user, school))) {
    const review = school.review as ReviewData | null
    const name = preview ? '' : String((req.user as any).name || '').trim().split(/\s+/)[0]
    return (
      <Gutter className="dashboard">
        {preview && (
          <p className="b61-review__note">
            This is what {school.name} sees when they sign in. The ticks only work for them. <a href="/admin">Back to your dashboard</a>
          </p>
        )}
        <ReviewScreen key={school.id} name={name} pages={await reviewPages(req.payload, school)} by={finishBy(review)} site={review?.site ?? null} preview={preview} />
      </Gutter>
    )
  }
  return (
    <Gutter className="dashboard">
      {looking && (
        <p className="b61-review__note">
          {school?.name} is reviewing its site and sees a shorter editor. <a href="/admin?view=school">See what they see</a>
        </p>
      )}
      <Welcome payload={req.payload} user={req.user} school={school} />
      {school && <DashboardAnalytics payload={req.payload} user={req.user} school={school} />}
    </Gutter>
  )
}
