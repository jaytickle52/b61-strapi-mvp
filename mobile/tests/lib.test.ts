import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contrast, paletteFor, readableOn } from '../src/lib/color'
import { addMonths, byMonth, monthWeeks, notOver, onDay, today } from '../src/lib/days'
import { htmlBlocks } from '../src/lib/html'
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

test('colors: text can always be read, whatever a school picks', () => {
  const base = { headingFont: '', bodyFont: '', uiFont: '', paper: '#f7f3ec', secondary: '#ffe08a', accent: '#ffd0d0' }
  for (const [tone, background, text] of [['light', '#ffffff', '#111111'], ['dark', '#101218', '#f2efe9']] as const) {
    for (const primary of ['#1f3a5f', '#ffe600', '#808080', '#ffffff', '#000000', 'nonsense']) {
      const p = paletteFor({ ...base, tone, background, text, primary })
      assert.ok(contrast(p.onPrimary, p.primary) >= 4.5, `${primary} band`)
      for (const c of [p.text, p.muted, p.link]) for (const on of [p.background, p.card]) assert.ok(contrast(c, on) >= 4.5, `${c} on ${on} (${tone}, ${primary})`)
    }
  }
  assert.equal(readableOn('#ffe600'), '#111111')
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
