import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contrast, schoolColors } from '../src/lib/color'
import { teacherGroups } from '../src/lib/teachers'
import { readSession, toDoCount, toDoLine } from '../src/lib/session'
import { addMonths, byMonth, currentWeek, monthMarks, monthWeeks, notOver, onDay, today } from '../src/lib/days'
import { dayLabel, factLines, rowDetail, savedWhen, timeRange } from '../src/lib/when'
import { byLine, commentCount, joined, postedWhen, withFace, dueByDay, dueNext, dueWhen, sentWhen } from '../src/lib/posts'
import { eventKey, forTheirGrades, inMonth, together } from '../src/lib/together'
import type { ClassEvent, ClassFeed, SchoolEvent } from '../src/lib/types'
import { htmlBlocks } from '../src/lib/html'
import { activeGrades, gradeList, readFollow, showCode, tidyCode, withGrades } from '../src/lib/follow'
import { calendarTimes, dial, googleUrl, subscribeUrl } from '../src/lib/links'

test('days: weeks, months and today at the school', () => {
  const weeks = monthWeeks('2026-02')
  assert.equal(weeks.length, 4)
  assert.deepEqual(weeks[0][0], '2026-02-01')
  assert.equal(monthWeeks('2027-05').flat().filter(Boolean).length, 31)
  assert.equal(addMonths('2026-12', 1), '2027-01')
  assert.equal(addMonths('2027-01', -1), '2026-12')
  // 02:00 UTC is still the evening before in South Carolina.
  assert.equal(today('America/New_York', new Date('2026-12-29T02:00:00Z')), '2026-12-28')
})

test('days: multi-day events show on every day, and ones under way sit in this month', () => {
  const trip = { firstDay: '2026-12-21', lastDay: '2027-01-02' }
  const game = { firstDay: '2027-02-03', lastDay: '2027-02-03' }
  assert.deepEqual(onDay([trip, game], '2026-12-31'), [trip])
  assert.deepEqual(notOver([trip, game], '2027-01-03'), [game])
  assert.deepEqual(byMonth([trip, game], '2027-01-01').map((g) => g.month), ['2027-01', '2027-02'])
})

test('days: the weekly message goes at the end of its Saturday', () => {
  const sent = { week: '2027-01-04' }
  assert.equal(currentWeek(sent, '2027-01-02'), sent)
  assert.equal(currentWeek(sent, '2027-01-09'), sent)
  assert.equal(currentWeek(sent, '2027-01-10'), null)
  assert.equal(currentWeek(undefined, '2027-01-10'), null)
})

test('to do: what each line says', () => {
  const day = (d: string) => d
  const t = { kind: 'sign' as const, dueOn: 'Friday', children: ['Ella', 'Owen'], mine: [], left: 0, done: false }
  assert.equal(toDoLine(t, day), 'Ella and Owen. Sign by Friday')
  assert.equal(toDoLine({ ...t, done: true }, day), 'Answered for Ella and Owen')
  const up = { ...t, kind: 'signup' as const, left: 1 }
  assert.equal(toDoLine(up, day), '1 spot left. Sign up by Friday')
  assert.equal(toDoLine({ ...up, left: 0 }, day), 'Full')
  assert.equal(toDoLine({ ...up, done: true, mine: ['Napkins', 'Clean up'] }, day), 'You have Napkins and Clean up')
  assert.equal(toDoCount([t, up]), '1 thing to do')
  assert.equal(toDoCount([up]), 'A sign-up is open')
  assert.equal(toDoCount([{ ...t, done: true }, { ...up, left: 0 }]), 'All caught up')
  assert.equal(readSession('{"slug":"a","token":"b","x":1}')?.token, 'b')
  for (const bad of [null, '', '{', '{"slug":"a"}', '[]']) assert.equal(readSession(bad), null)
})

test('colors: any school color comes out readable, and only as dark as it must be', () => {
  for (const picked of ['#1e2d4a', '#2e5e4e', '#c9a227', '#5aa9e6', '#7a1f2b', '#ffe600', '#ffffff', '#000000', '#fc0', 'nonsense']) {
    const c = schoolColors(picked)
    for (const on of ['#ffffff', '#f2f3f0', c.schoolTint]) assert.ok(contrast(c.school, on) >= 4.5, `${picked} on ${on}`)
    for (const fill of [c.school, c.schoolDeep]) assert.ok(contrast(c.onSchool, fill) >= 4.5, `${picked} button`)
  }
  // The two schools written out in the design system.
  assert.equal(schoolColors('#1e2d4a').school, '#1e2d4a')
  assert.equal(schoolColors('#1e2d4a').schoolDeep, '#162035')
  assert.equal(schoolColors('#2e5e4e').schoolDeep, '#214438')
})

const base = { allDay: false, startsAt: '2027-01-21T14:00:00.000Z', endsAt: '2027-01-21T16:00:00.000Z', firstDay: '2027-01-21', lastDay: '2027-01-21', location: 'Elementary building' }
const NY = 'America/New_York'
test('when: a date is never said twice', () => {
  assert.equal(rowDetail(base, NY, '2027-01'), '9:00 to 11:00 AM, Elementary building')
  assert.equal(dayLabel(base, '2027-01'), 'Thu')
  assert.equal(rowDetail(base, NY), 'Thursday, 9:00 to 11:00 AM, Elementary building')
  assert.equal(dayLabel(base), 'Jan')
  assert.deepEqual(factLines(base, NY), ['Thursday, January 21', '9:00 to 11:00 AM'])
  assert.equal(timeRange({ ...base, endsAt: '2027-01-21T17:00:00.000Z' }, NY), '9:00 AM to 12:00 PM')
  assert.equal(timeRange({ ...base, endsAt: null }, NY), '9:00 AM')
  const trip = { ...base, allDay: true, firstDay: '2026-12-23', lastDay: '2027-01-03', location: null }
  assert.equal(rowDetail(trip, NY, '2026-12'), 'Through Sunday, January 3')
  // Still going in January: the left side has to say December.
  assert.equal(dayLabel(trip, '2027-01'), 'Dec')
  assert.deepEqual(factLines(trip, NY), ['Wednesday, December 23', 'Through Sunday, January 3'])
  assert.equal(rowDetail({ ...trip, lastDay: '2026-12-23' }, NY, '2026-12'), 'All day')
})

test('when: how old the saved copy is', () => {
  const now = new Date(2026, 11, 28, 9, 0)
  assert.equal(savedWhen(new Date(2026, 11, 28, 7, 42).getTime(), now), 'today at 7:42 AM')
  assert.equal(savedWhen(new Date(2026, 11, 27, 23, 5).getTime(), now), 'yesterday at 11:05 PM')
  assert.equal(savedWhen(new Date(2026, 11, 24, 7, 0).getTime(), now), 'Thursday, December 24 at 7:00 AM')
})

test('month: a break is a band, a one-day event a dot', () => {
  const marks = monthMarks([{ firstDay: '2026-12-23', lastDay: '2027-01-03' }, { firstDay: '2026-12-10', lastDay: '2026-12-10' }], '2026-12')
  assert.deepEqual([...marks.dot], ['2026-12-10'])
  assert.equal(marks.band.size, 9)
})

test('html: each kind of content the website can send', () => {
  const b = htmlBlocks(
    '<p><strong>Bold &lt;x&gt;</strong> and <a href="https://a.example/x?a=1&amp;b=2">link</a></p><h2>Head</h2>' +
      '<ul class="checklist"><li class="done">Lunch</li><li class="todo">Coat</li></ul><ol><li>One<ul><li>Deep</li></ul></li></ol>' +
      '<p class="emphasis">Big</p><blockquote><p>Said</p><cite>Someone</cite></blockquote>' +
      '<div class="callout important"><p><strong>Heads up</strong></p><p>Now</p></div><p class="button"><a href="https://b.example">Go</a></p>' +
      '<img src="https://c.example/i.jpg" alt="A dog"><table><tr><th>H</th></tr><tr><td>1</td></tr></table><hr><p></p><p>a<br>b</p>',
  ) as any[]
  assert.deepEqual(b.map((x) => x.type), ['text', 'text', 'list', 'list', 'text', 'quote', 'callout', 'button', 'image', 'table', 'rule', 'text'])
  assert.deepEqual(b[0].spans, [{ text: 'Bold <x>', bold: true }, { text: ' and ' }, { text: 'link', href: 'https://a.example/x?a=1&b=2' }])
  assert.deepEqual(b[2].items.map((i: any) => i.done), [true, false])
  assert.equal(b[3].items[0].blocks[1].type, 'list')
  assert.equal(b[6].tone, 'important')
  assert.equal(b[11].spans.map((s: any) => s.text).join(''), 'a\nb')
})

test('phone: numbers dial, calendars open, all-day events keep their day', () => {
  assert.equal(dial('(864) 555-0100 ext. 12'), 'tel:8645550100,12')
  assert.equal(dial('+1 864-555-0100'), 'tel:+18645550100')
  assert.equal(subscribeUrl('https://a.example/calendar.ics?school=x', 'ios'), 'webcal://a.example/calendar.ics?school=x')
  assert.match(subscribeUrl('https://a.example/c.ics', 'android'), /cid=webcal%3A%2F%2Fa\.example/)
  const e = { title: 'Break', allDay: true, startsAt: '2026-12-21T05:00:00.000Z', endsAt: '2027-01-01T05:00:00.000Z', firstDay: '2026-12-21', lastDay: '2027-01-01', location: null, summary: null }
  assert.equal(calendarTimes(e, 'android').endDate.toISOString(), '2027-01-02T00:00:00.000Z')
  assert.equal(calendarTimes(e, 'ios').startDate.getDate(), 21)
  assert.match(googleUrl(e), /dates=20261221%2F20270102/)
  const timed = { ...e, allDay: false, startsAt: '2027-02-03T23:00:00.000Z', endsAt: null }
  assert.equal(calendarTimes(timed, 'ios').endDate.toISOString(), '2027-02-04T00:00:00.000Z')
})

test('school code: tidied however it is typed, shown the way the school sends it', () => {
  assert.equal(tidyCode(' k7qm-3xvp '), 'K7QM3XVP')
  assert.equal(tidyCode('K7QM 3XVP extra'), 'K7QM3XVP')
  assert.equal(showCode('K7QM3XVP'), 'K7QM-3XVP')
  assert.equal(showCode('K7QM'), 'K7QM')
  // Deleting back over the dash never gets stuck.
  assert.equal(tidyCode(showCode('K7QM3').slice(0, -1)), 'K7QM')
})

test('grades: only ones the school offers count, and are added to an address', () => {
  assert.deepEqual(activeGrades(['g2', 'g9'], [{ value: 'g2' }]), ['g2'])
  assert.deepEqual(activeGrades(['g2'], undefined), ['g2'])
  assert.equal(withGrades('/news', []), '/news')
  assert.equal(withGrades('/events?month=2027-01', ['k', 'g2']), '/events?month=2027-01&grades=k,g2')
  assert.equal(gradeList(['Pre-K', 'Kindergarten', '2nd Grade']), 'Pre-K, Kindergarten and 2nd Grade')
})

test('saved choice: anything unreadable asks for the code again', () => {
  const f = { code: 'K7QM3XVP', slug: 'x', grades: ['k'], alerts: true }
  assert.deepEqual(readFollow(JSON.stringify(f)), f)
  for (const bad of [null, '', 'cedar-ridge', '{}', '[]', '{"code":1}']) assert.equal(readFollow(bad), null)
})

test('My Teachers: each child by grade, homeroom first, picked grades when signed out', () => {
  const who = (id: number, name: string, teaches?: string[]) => ({ id, name, role: '', department: null, email: null, phone: null, photo: null, teaches })
  const staff = [who(1, 'Music', ['k', 'g1', 'g2']), who(2, 'Head'), who(3, 'Second', ['g2']), who(4, 'Office', [])]
  const names = (g: ReturnType<typeof teacherGroups>) => g.map((x) => `${x.title}: ${x.teachers.map((p) => p.name)}`)
  const kids = [{ firstName: 'Ella', grade: '2nd Grade', grades: ['g2'] }, { firstName: 'Ty', grade: '8th Grade', grades: ['g8'] }]
  assert.deepEqual(names(teacherGroups(staff, kids, [])), ['Ella, 2nd Grade: Second,Music', 'Ty, 8th Grade: '])
  assert.deepEqual(names(teacherGroups(staff, undefined, [{ value: 'k', label: 'Kindergarten' }])), ['Kindergarten: Music'])
  assert.deepEqual(teacherGroups(staff, [], []), [])
})

test('Homework and messages: when it is due, and when it was sent', () => {
  const due = (day: string) => dueWhen(day, '2027-01-06')
  assert.deepEqual(['2027-01-06', '2027-01-07', '2027-01-12', '2027-01-13'].map(due), ['today', 'tomorrow', 'Tuesday', 'January 13'])
  const work = (due: string, items?: number) => ({ id: due, classId: 'c', title: '', html: '', due, author: '', files: [], items })
  // Something from a website that doesn't count them yet is one thing.
  const list = [work('2027-01-08', 2), work('2027-01-07', 3), work('2027-01-07')]
  assert.equal(dueNext(list, '2027-01-06'), '4 due tomorrow')
  assert.equal(dueNext([], '2027-01-06'), null)
  assert.deepEqual(dueByDay(list).map((d) => [d.day, d.items.length]), [['2027-01-07', 2], ['2027-01-08', 1]])
  const now = new Date('2027-01-06T15:00:00Z')
  assert.equal(sentWhen('2027-01-06T03:05:00Z', 'America/New_York', now), 'Yesterday, 10:05 PM')
  assert.equal(sentWhen('2027-01-04T15:00:00Z', 'America/New_York', now), 'Monday, 10:00 AM')
})

test('Classes: when it was posted, by whom, and older posts kept', () => {
  const now = new Date('2027-01-06T15:00:00Z')
  const when = (iso: string) => postedWhen(iso, 'America/New_York', now)
  // 03:00 UTC is still the evening before at the school.
  assert.deepEqual(['2027-01-06T14:00:00Z', '2027-01-06T03:00:00Z', '2027-01-04T15:00:00Z', '2026-12-12T15:00:00Z'].map(when), ['today', 'yesterday', 'Monday', 'December 12, 2026'])
  const post = (id: string, at: string, classId = 'c') => ({ id, classId, title: id, html: '', commentsOn: true, author: 'Mrs. Carter', at, files: [], faces: [{ id: 'love', emoji: '', label: 'Love', count: 2 }, { id: 'wow', emoji: '', label: 'Wow', count: 0 }], mine: 'love', comments: [] })
  const feed = (posts: ReturnType<typeof post>[], more: boolean) => ({ timezone: 'America/New_York', children: [], classes: [{ id: 'c', name: 'Mrs. Carter’s 2nd Grade', teachers: [] }, { id: 'a', name: 'Art', teachers: [] }], more, posts })
  const child = (...classes: string[]) => ({ id: 'k', firstName: 'Ella', grade: null, classes })
  const [a, b, c] = [post('a', '2027-01-06T14:00:00.000Z', 'a'), post('b', '2027-01-05T14:00:00.000Z'), post('c', '2027-01-04T14:00:00.000Z')]
  assert.equal(byLine(b, feed([], false), child('c'), now), 'Mrs. Carter, yesterday')
  assert.equal(byLine(a, feed([], false), child('c', 'a'), now), 'Mrs. Carter, Art, today')
  assert.equal(byLine(b, feed([], false), child('c', 'a'), now), 'Mrs. Carter’s 2nd Grade, yesterday')
  const ids = (f: ClassFeed) => `${f.posts.map((p) => p.id)} ${f.more}`
  assert.equal(ids(joined(feed([a, b], true), feed([b, c], false))), 'a,b,c false')
  assert.equal(ids(joined(feed([a], false), feed([a, b], false))), 'a false')
  assert.deepEqual(withFace(a, 'wow').faces.map((f) => f.count), [1, 1])
  assert.deepEqual(withFace(a, null).faces.map((f) => f.count), [1, 0])
  assert.deepEqual([0, 1, 2].map(commentCount), ['Comment', '1 comment', '2 comments'])
})

test('calendar: school days and class events are one list', () => {
  const school = (slug: string, more: Partial<SchoolEvent>) => ({ slug, title: slug, allDay: true, grades: [], ...more }) as SchoolEvent
  const party = { id: '7', title: 'Thanksgiving party', classes: ['K5'], allDay: false, startsAt: '2027-11-23T15:00:00.000Z', firstDay: '2027-11-23', lastDay: '2027-11-23' } as unknown as ClassEvent
  const off = school('thanksgiving', { noSchool: true, startsAt: '2027-11-24T05:00:00.000Z', firstDay: '2027-11-24', lastDay: '2027-11-26' })
  const game = school('game', { allDay: false, startsAt: '2027-11-23T14:00:00.000Z', firstDay: '2027-11-23', lastDay: '2027-11-23', grades: ['12th Grade'] })
  const fair = school('fair', { startsAt: '2027-11-23T05:00:00.000Z', firstDay: '2027-11-23', lastDay: '2027-11-23' })
  assert.deepEqual(together([off, game, fair], [party]).map(eventKey), ['fair', 'game', 'class-7', 'thanksgiving'])
  assert.deepEqual(inMonth([party], '2027-11'), [party])
  assert.deepEqual(inMonth([party], '2027-12'), [])
  const offered = [{ value: 'k5', label: 'K5' }, { value: '12', label: '12th Grade' }]
  assert.deepEqual(forTheirGrades([off, game], ['k5'], offered), [off])
  assert.deepEqual(forTheirGrades([off, game], [], offered), [off, game])
  assert.deepEqual(forTheirGrades([off, game], ['gone'], offered), [off, game])
})
