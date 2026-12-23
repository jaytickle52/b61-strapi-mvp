import { redirect } from 'next/navigation'
import PageHeader from '@/components/PageHeader'
import ParentCalendar from '@/components/ParentCalendar'
import { parentSignedIn } from '@/lib/parent-access'

export const metadata = { title: 'Family calendar', robots: { index: false } }

export default async function ParentCalendarPage() {
  if (!(await parentSignedIn())) redirect('/parents')
  return (
    <>
      <PageHeader title="Family calendar" intro="Events and updates for current families. Parents-only items never appear on the public website." crumbs={[{ name: 'Parent resources', path: '/parents' }, { name: 'Family calendar', path: '/parents/calendar' }]} />
      <ParentCalendar />
    </>
  )
}
