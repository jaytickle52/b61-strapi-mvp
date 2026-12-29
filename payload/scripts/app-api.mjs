// School app connection test: what /api/app/v1 gives the app, and above all
// what it never gives (drafts, parents-only items, other schools, schools that
// aren't in the app, staff-only fields). Also the shared school ID.
//
//   BASE_URL=http://localhost:3000 SMOKE_EMAIL=... SMOKE_PASSWORD=... node scripts/app-api.mjs
//
// Creates throwaway records in the demo schools and removes them; run on a test database.

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const RUN = Date.now().toString(36)
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

let passed = 0
const failures = []
const check = (ok, what) => {
  if (ok) passed++
  else failures.push(what)
  console.log(`${ok ? '  ok ' : 'FAIL '} ${what}`)
}

let token = ''
async function api(method, path, body) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `JWT ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}
async function app(path, headers = {}) {
  const res = await fetch(`${BASE}/api/app/v1${path}`, { headers, redirect: 'manual' })
  const text = await res.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {}
  return { status: res.status, json, text, headers: res.headers }
}

const made = []
async function make(collection, data) {
  if (collection === 'news' || collection === 'events') data = { slug: data.title.toLowerCase().replace(/\s+/g, '-'), generateSlug: false, ...data }
  const r = await api('POST', `/${collection}`, { _status: 'published', ...data })
  if (!r.json?.doc) throw new Error(`Couldn't create ${collection}: ${r.status} ${JSON.stringify(r.json)}`)
  made.push([collection, r.json.doc.id])
  return r.json.doc
}

const rich = (...children) => ({ root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children } })
const txt = (text, format = 0) => ({ type: 'text', text, format, detail: 0, mode: 'normal', style: '', version: 1 })
const para = (...children) => ({ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0, children })
const linkTo = (url, text) => ({ type: 'link', version: 3, format: '', indent: 0, direction: 'ltr', fields: { linkType: 'custom', url, newTab: false }, children: [txt(text)] })
const block = (blockType, fields) => ({ type: 'block', version: 2, format: '', fields: { id: `${blockType}${RUN}`, blockName: '', blockType, ...fields } })

async function main() {
  token = (await api('POST', '/users/login', { email: process.env.SMOKE_EMAIL, password: process.env.SMOKE_PASSWORD })).json?.token
  if (!token) throw new Error("Can't sign in")
  const schools = (await api('GET', '/schools?limit=50&depth=0')).json.docs
  const cedar = schools.find((s) => s.slug === 'cedar-ridge')
  const harbor = schools.find((s) => s.slug === 'harbor-oaks')
  const now = Date.now()
  const at = (days) => new Date(now + days * 86400000).toISOString()

  console.log('\nShared school ID')
  check(schools.every((s) => UUID.test(s.sharedId ?? '')), 'every school has a shared ID')
  check(new Set(schools.map((s) => s.sharedId)).size === schools.length, '… and each one is different')
  const fresh = (await api('POST', '/schools', { name: `App test ${RUN}`, slug: `app-test-${RUN}` })).json?.doc
  made.push(['schools', fresh?.id])
  check(UUID.test(fresh?.sharedId ?? ''), 'a new school gets one by itself')
  check(fresh?.inApp === false, 'a new school is not in the app until someone ticks the box')
  check((await api('PATCH', `/schools/${fresh.id}`, { sharedId: 'nope' })).status === 400, 'something that is not an ID is refused')
  check((await api('PATCH', `/schools/${fresh.id}`, { sharedId: '' })).status === 400, "it can't be emptied")
  check((await api('PATCH', `/schools/${fresh.id}`, { sharedId: cedar.sharedId })).status === 400, "another school's ID is refused")
  const other = (await api('PATCH', `/schools/${fresh.id}`, { name: `App test ${RUN}` })).json?.doc
  check(other?.sharedId === fresh.sharedId, 'other edits leave it alone')
  const pasted = await api('PATCH', `/schools/${fresh.id}`, { sharedId: ' 3F2B8C1E-5D4A-4E6F-9A7B-1C2D3E4F5A6B ' })
  check(pasted.json?.doc?.sharedId === '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b', 'a pasted ID is tidied and saved')

  console.log('\nSchool picker')
  const list = await app('')
  const slugs = (list.json?.schools ?? []).map((s) => s.slug)
  check(list.status === 200 && slugs.includes('cedar-ridge') && slugs.includes('harbor-oaks'), 'lists the schools in the app')
  check(!slugs.includes(fresh.slug), 'leaves out a school that is not in the app')
  check(!list.text.includes(cedar.sharedId), "doesn't give out shared IDs")
  check((await app(`/${fresh.slug}`)).status === 404 && (await app(`/${fresh.slug}/news`)).status === 404, "a school that isn't in the app doesn't answer")
  await api('PATCH', `/schools/${fresh.id}`, { inApp: true })
  check((await app(`/${fresh.slug}`)).json?.name === `App test ${RUN}`, '… and answers once the box is ticked')
  await api('PATCH', `/schools/${fresh.id}`, { inApp: false })
  check((await app(`/${fresh.slug}`)).status === 404, '… and stops when it is unticked')
  check((await app('/no-such-school')).status === 404, 'an unknown school is not found')

  console.log('\nSchool details')
  const cfg = await app('/cedar-ridge')
  check(cfg.json?.name?.startsWith('Cedar Ridge') && /^#/.test(cfg.json?.theme?.primary), 'gives the name and colors')
  check(cfg.json?.links?.length > 0 && cfg.json.links.every((c) => c.links.every((l) => /^https?:\/\//.test(l.url))), 'quick links are full addresses')
  check(!/parentPassword|parentLinks|gaPropertyId|formRecipients|customCss|sharedId/.test(cfg.text), 'no private settings')
  check((await fetch(cfg.json.calendarFeed)).headers.get('content-type')?.startsWith('text/calendar'), 'the calendar address works')
  const site = await fetch(cfg.json.links[0].links[0].url, { redirect: 'manual' })
  check(site.status === 307 && new URL(site.headers.get('location'), BASE).pathname === '/about', 'a link opens that page at that school')
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', '/\t/evil.example']) {
    const r = await fetch(`${BASE}/next/school/cedar-ridge?to=${encodeURIComponent(bad)}`, { redirect: 'manual' })
    check(new URL(r.headers.get('location') ?? '/', BASE).href === `${new URL(BASE).origin}/`, `never sends anyone to another website (${JSON.stringify(bad)})`)
  }

  for (const [to, want] of [['/visit?a=1#map', '/visit?a=1#map'], ['/é', '/%C3%A9'], ['/日本', '/%E6%97%A5%E6%9C%AC'], ['/\x00', '/']]) {
    const r = await fetch(`${BASE}/next/school/cedar-ridge?to=${encodeURIComponent(to)}`, { redirect: 'manual' })
    const at = new URL(r.headers.get('location') ?? 'http://none/', BASE)
    check(r.status === 307 && at.pathname + at.search + at.hash === want, `odd addresses don't break it (${JSON.stringify(to)})`)
  }

  console.log('\nNews')
  const cat = await make('news-categories', { school: cedar.id, name: `App cat ${RUN}`, slug: `app-cat-${RUN}`, generateSlug: false, _status: undefined })
  const body = rich(
    para(txt('Bold <words>', 1), txt(' and a '), linkTo('/about', 'page'), txt(', a '), linkTo('javascript:alert(1)', 'trick')),
    { type: 'list', listType: 'check', tag: 'ul', start: 1, format: '', indent: 0, version: 1, direction: 'ltr', children: [{ type: 'listitem', value: 1, checked: true, format: '', indent: 0, version: 1, direction: 'ltr', children: [txt('Lunch')] }] },
    block('emphasis', { text: 'Standout line' }),
    block('callout', { tone: 'important', title: 'Heads up', text: 'Read & reply' }),
  )
  const post = await make('news', { school: cedar.id, title: `App news ${RUN}`, date: at(1), audience: 'public', categories: [cat.id], body })
  await make('news', { school: cedar.id, title: `App parents news ${RUN}`, date: at(1), audience: 'parents' })
  await make('news', { school: cedar.id, title: `App draft news ${RUN}`, date: at(1), audience: 'public', _status: 'draft' })
  const news = await app('/cedar-ridge/news')
  check(news.json?.news?.[0]?.title === post.title, 'a new post shows at once, newest first')
  check(!news.text.includes('App parents news') && !news.text.includes('App draft news'), 'no parents-only or draft posts')
  check(!(await app('/harbor-oaks/news')).text.includes(RUN), "nothing from one school in another's news")
  const only = await app(`/cedar-ridge/news?category=${cat.slug}`)
  check(only.json?.news?.length === 1 && only.json.categories.some((c) => c.slug === cat.slug), 'filters by category')
  check((await app('/cedar-ridge/news?category=nope')).status === 404, 'an unknown category is not found')
  const one = await app(`/cedar-ridge/news/${post.slug}`)
  const html = one.json?.html ?? ''
  check(html.includes('<strong>Bold &lt;words&gt;</strong>') && html.includes('Standout line') && html.includes('Read &amp; reply') && html.includes('<li class="done">Lunch</li>'), 'the post body comes as simple HTML')
  check(/href="https?:\/\/[^"]+%2Fabout"/.test(html) && !html.includes('javascript:'), 'its links are full addresses, and unsafe ones are dropped')
  for (const [who, headers] of [['a visitor', {}], ['a signed-in Banner 61 admin', { Authorization: `JWT ${token}`, Cookie: `payload-token=${token}` }]]) {
    check((await app(`/cedar-ridge/news/app-parents-news-${RUN}`, headers)).status === 404, `a parents-only post is not found for ${who}`)
    check((await app(`/cedar-ridge/news/app-draft-news-${RUN}`, headers)).status === 404, `a draft post is not found for ${who}`)
  }
  check((await app(`/harbor-oaks/news/${post.slug}`)).status === 404, "a post isn't found at another school")

  console.log('\nEvents')
  const ev = await make('events', { school: cedar.id, title: `App event ${RUN}`, startsAt: at(3), audience: 'public', location: 'Gym' })
  await make('events', { school: cedar.id, title: `App parents event ${RUN}`, startsAt: at(3), audience: 'parents' })
  await make('events', { school: cedar.id, title: `App past event ${RUN}`, startsAt: at(-40), audience: 'public' })
  const events = await app('/cedar-ridge/events')
  const mine = events.json?.events?.find((e) => e.slug === ev.slug)
  check(mine?.when && mine.location === 'Gym' && /^\d{4}-\d\d-\d\d$/.test(mine.firstDay), 'upcoming events with day and wording')
  check(!events.text.includes('App parents event') && !events.text.includes('App past event'), 'no parents-only or past events')
  check((await app(`/cedar-ridge/events/app-parents-event-${RUN}`)).status === 404, 'a parents-only event is not found')
  check((await app(`/cedar-ridge/events/${ev.slug}`)).json?.url, 'one event opens')
  const month = await app(`/cedar-ridge/events?month=${mine.firstDay.slice(0, 7)}`)
  check(month.json?.events?.some((e) => e.slug === ev.slug) && !month.text.includes('App parents event'), 'a month lists its public events')
  for (const m of ['2026-13', '9999-12', '0001-01']) check((await app(`/cedar-ridge/events?month=${m}`)).status === 400, `a nonsense month is refused (${m})`)
  // 7 PM to midnight Eastern on 19 January.
  const late = await make('events', { school: cedar.id, title: `App late event ${RUN}`, startsAt: '2090-01-20T00:00:00.000Z', endsAt: '2090-01-20T05:00:00.000Z', audience: 'public' })
  check((await app(`/cedar-ridge/events/${late.slug}`)).json?.lastDay === '2090-01-19', 'an evening event ending at midnight stays on its own day')

  console.log('\nAnnouncements')
  const ann = (title, extra = {}) => make('announcements', { school: cedar.id, title: `${title} ${RUN}`, style: 'standard', showOn: 'all', display: 'bar', startsAt: at(-0.01), ...extra })
  await ann('Plain bar')
  await ann('Urgent bar', { style: 'urgent' })
  await ann('Trick bar', { button: { label: 'Go', link: { type: 'url', url: 'javascript:alert(1)' } } })
  await ann('Pop-up', { display: 'popup' })
  await ann('Tomorrow bar', { startsAt: at(1) })
  await ann('Over bar', { startsAt: at(-3), endsAt: at(-1) })
  await ann('Draft bar', { _status: 'draft' })
  const bars = await app('/cedar-ridge/announcements')
  check(bars.json?.announcements?.[0]?.title === `Urgent bar ${RUN}` && bars.text.includes(`Plain bar ${RUN}`), 'bars showing now, urgent first')
  check(!bars.text.includes('javascript:'), 'an unsafe button link is dropped')
  check(!/Pop-up|Tomorrow bar|Over bar|Draft bar/.test(bars.text), 'no pop-ups, drafts, or bars that are over or not started')

  console.log('\nStaff')
  await make('staff', { school: cedar.id, name: `App Teacher ${RUN}`, role: 'Teacher', phone: '(864) 555-0100', email: 'teacher@example.com' })
  await make('staff', { school: cedar.id, name: `App Draft Teacher ${RUN}`, role: 'Teacher', _status: 'draft' })
  const staff = await app('/cedar-ridge/staff')
  check(staff.json?.staff?.find((p) => p.name === `App Teacher ${RUN}`)?.phone === '(864) 555-0100', 'staff with phone and email')
  check(!staff.text.includes('App Draft Teacher'), 'no draft staff')
  const withPhoto = staff.json?.staff?.find((p) => p.photo)
  if (withPhoto) check((await fetch(withPhoto.photo.medium)).status === 200, 'staff photos open from their full address')

  console.log('\nRead-only')
  for (const method of ['POST', 'PATCH', 'DELETE']) {
    const r = await fetch(`${BASE}/api/app/v1/cedar-ridge/news`, { method, headers: { Authorization: `JWT ${token}` } })
    check(r.status === 405, `${method} is refused`)
  }
  check((await app('/cedar-ridge/pages')).status === 404 && (await app('/cedar-ridge/news/a/b')).status === 404, 'anything else is not found')
}

try {
  await main()
} catch (e) {
  failures.push(`crashed: ${e.message}`)
  console.error(e)
} finally {
  for (const [collection, id] of made.reverse()) if (id) await api('DELETE', `/${collection}/${id}`)
}

console.log(`\n${passed} passed, ${failures.length} failed`)
if (failures.length) {
  console.error('School app test FAILED:\n- ' + failures.join('\n- '))
  process.exit(1)
}
