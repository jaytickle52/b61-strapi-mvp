// School app connection test: what /api/app/v1 gives the app, and above all
// what it never gives (anything without the school's code, drafts, other
// schools, staff-only fields). Also the shared school ID, and phone alerts
// through a pretend Expo: start the site with APP_PUSH_URL=http://localhost:8799
// (and This Week through a pretend Banner Connect: BANNER_CONNECT_URL=http://localhost:8798).
//
//   BASE_URL=http://localhost:3000 SMOKE_EMAIL=... SMOKE_PASSWORD=... node scripts/app-api.mjs
//
// Creates throwaway records in the demo schools and removes them; run on a test database.

import { createServer } from 'node:http'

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
/** app('cedar-ridge/news'): the first part picks whose code to send. */
const codes = {}
async function app(path, headers = {}, init = {}) {
  const [, slug, rest] = /^\/([^/?]*)(.*)$/.exec(path)
  const res = await fetch(`${BASE}/api/app/v1${rest}`, { headers: { Authorization: `School ${codes[slug] ?? slug}`, ...headers }, redirect: 'manual', ...init })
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

  console.log('\nSchool code')
  const CODE = /^[A-HJKMNP-TV-Z2-9]{8}$/
  check(schools.every((x) => CODE.test(x.appCode ?? '')) && new Set(schools.map((x) => x.appCode)).size === schools.length, 'every school has its own code')
  for (const x of [...schools, fresh]) codes[x.slug] = x.appCode
  check(CODE.test(fresh.appCode ?? ''), 'a new school gets one by itself')
  const wrong = await app('/K7QMZZZZ')
  check(wrong.status === 401 && (await app(`/${fresh.slug}`)).text === wrong.text, 'a wrong code and a school whose app is off get the same answer')
  check((await fetch(`${BASE}/api/app/v1`)).status === 401 && (await fetch(`${BASE}/api/app/v1/cedar-ridge`)).status === 401, 'no code, no answer: schools are never listed')
  check((await fetch(`${BASE}/api/app/v1`, { headers: { Authorization: `JWT ${token}`, Cookie: `payload-token=${token}` } })).status === 401, '… even for a signed-in Banner 61 admin')
  check((await app(`/${cedar.appCode.slice(0, 4).toLowerCase()}-${cedar.appCode.slice(4)}`)).status === 200, 'typed in lower case with a dash is fine')
  await api('PATCH', `/schools/${fresh.id}`, { inApp: true })
  check((await app(`/${fresh.slug}`)).json?.name === `App test ${RUN}`, 'a school answers once its app is on')
  await api('PATCH', `/schools/${fresh.id}`, { appCode: 'AAAAAAAA' })
  check((await app(`/${fresh.slug}`)).status === 200, "a code can't be typed in by hand")
  const shown = await api('GET', `/schools/${fresh.id}/app-code`)
  check(shown.json?.code?.replace('-', '') === fresh.appCode && shown.json.on, 'School settings shows the code')
  const renewed = await api('POST', `/schools/${fresh.id}/app-code`)
  check((await app(`/${fresh.slug}`)).status === 401, 'after "Make a new code" the old one stops at once')
  codes[fresh.slug] = renewed.json?.code
  check((await app(`/${fresh.slug}`)).status === 200, '… and the new one works')
  await api('PATCH', `/schools/${fresh.id}`, { inApp: false })
  check((await app(`/${fresh.slug}`)).status === 401, 'switching the app off stops it')

  // School accounts: an Editor sees the code, only a School Admin changes it, a Contributor and other schools get nothing.
  const admin = token
  const signIn = async (role, school) => {
    const email = `app-${role}-${school.slug}-${RUN}@example.com`
    const password = `Pw-${RUN}-school-app-1`
    token = admin
    const u = await api('POST', '/users', { email, password, name: role, role: 'editor', tenants: [{ tenant: school.id, role }] })
    if (!u.json?.doc) throw new Error(`Couldn't make ${role}: ${JSON.stringify(u.json)}`)
    made.push(['users', u.json.doc.id])
    token = ''
    token = (await api('POST', '/users/login', { email, password })).json?.token ?? ''
  }
  const path = `/schools/${cedar.id}/app-code`
  token = ''
  check((await api('GET', path)).status === 403 && (await api('POST', path)).status === 403, 'a visitor gets no code from the editor')
  check(!/appCode/.test(JSON.stringify((await api('GET', '/schools?depth=0')).json)), '… nor from the schools list')
  await signIn('contributor', cedar)
  check((await api('GET', path)).status === 403, 'a Contributor gets no code')
  await signIn('editor', cedar)
  check((await api('GET', path)).status === 200 && (await api('POST', path)).status === 403, 'an Editor sees the code but can\u2019t change it')
  check((await api('GET', `/schools/${harbor.id}/app-code`)).status === 403, "… and not another school's")
  check(!/appCode/.test(JSON.stringify((await api('GET', `/schools/${cedar.id}`)).json)), '… nor in the school record')
  token = admin

  console.log('\nSchool details')
  const cfg = await app('/cedar-ridge')
  check(cfg.json?.name?.startsWith('Cedar Ridge') && /^#/.test(cfg.json?.theme?.primary), 'gives the name and colors')
  check(!('actions' in cfg.json) && !('links' in cfg.json), 'no Inquire, Visit or Apply buttons: the app is for families already here')
  check(!/parentPassword|parentLinks|gaPropertyId|formRecipients|customCss|sharedId|appCode/.test(cfg.text), 'no private settings')
  check((await fetch(cfg.json.calendarFeed)).headers.get('content-type')?.startsWith('text/calendar'), 'the calendar address works')
  check(cfg.headers.get('cache-control') === 'private, no-store', 'answers are never kept by a cache on the way')
  const site = await fetch(`${BASE}/next/school/cedar-ridge?to=/about`, { redirect: 'manual' })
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
  const post = await make('news', { school: cedar.id, title: `App news ${RUN}`, date: at(1.5), audience: 'public', categories: [cat.id], body })
  await make('news', { school: cedar.id, title: `App parents news ${RUN}`, date: at(1), audience: 'parents' })
  await make('news', { school: cedar.id, title: `App draft news ${RUN}`, date: at(1), audience: 'public', _status: 'draft' })
  const news = await app('/cedar-ridge/news')
  check(news.json?.news?.[0]?.title === post.title, 'a new post shows at once, newest first')
  check(news.text.includes('App parents news') && !news.text.includes('App draft news'), 'parents-only posts, never drafts')
  check(!(await app('/harbor-oaks/news')).text.includes(RUN), "nothing from one school in another's news")
  const only = await app(`/cedar-ridge/news?category=${cat.slug}`)
  check(only.json?.news?.length === 1 && only.json.categories.some((c) => c.slug === cat.slug), 'filters by category')
  check((await app('/cedar-ridge/news?category=nope')).status === 404, 'an unknown category is not found')
  const one = await app(`/cedar-ridge/news/${post.slug}`)
  const html = one.json?.html ?? ''
  check(html.includes('<strong>Bold &lt;words&gt;</strong>') && html.includes('Standout line') && html.includes('Read &amp; reply') && html.includes('<li class="done">Lunch</li>'), 'the post body comes as simple HTML')
  check(/href="https?:\/\/[^"]+%2Fabout"/.test(html) && !html.includes('javascript:'), 'its links are full addresses, and unsafe ones are dropped')
  for (const [who, headers] of [['a visitor', {}], ['a signed-in Banner 61 admin', { Authorization: `JWT ${token}`, Cookie: `payload-token=${token}` }]]) {
    const open = await fetch(`${BASE}/api/app/v1/news/app-parents-news-${RUN}`, { headers })
    check(open.status === 401, `a parents-only post needs the code (${who})`)
  }
  check((await app(`/cedar-ridge/news/app-draft-news-${RUN}`)).status === 404, 'a draft post is not found')
  const forParents = await app(`/cedar-ridge/news/app-parents-news-${RUN}`)
  check(forParents.status === 200 && forParents.json.url === null && one.json.url, "a parents-only post has no website address to share; a public one does")
  // The website itself is unchanged: parents-only items stay off every public route.
  for (const p of [`/api/news?where[slug][equals]=app-parents-news-${RUN}`, `/api/news?where[slug][equals]=app-parents-news-${RUN}&context[b61FamilyRead]=true&b61FamilyRead=true`]) {
    const r = await (await fetch(BASE + p, { headers: { Authorization: `School ${cedar.appCode}` } })).json()
    check(r.docs?.length === 0, 'the public API still hides it, code or not')
  }
  check(!(await (await fetch(`${BASE}/news`, { headers: { Cookie: 'b61-school=cedar-ridge' } })).text()).includes('App parents news'), 'the website still hides it')
  check((await app(`/harbor-oaks/news/${post.slug}`)).status === 404, "a post isn't found at another school")

  console.log('\nEvents')
  const ev = await make('events', { school: cedar.id, title: `App event ${RUN}`, startsAt: at(3), audience: 'public', location: 'Gym' })
  await make('events', { school: cedar.id, title: `App parents event ${RUN}`, startsAt: at(3), audience: 'parents' })
  await make('events', { school: cedar.id, title: `App past event ${RUN}`, startsAt: at(-40), audience: 'public' })
  const events = await app('/cedar-ridge/events')
  const mine = events.json?.events?.find((e) => e.slug === ev.slug)
  check(mine?.when && mine.location === 'Gym' && /^\d{4}-\d\d-\d\d$/.test(mine.firstDay), 'upcoming events with day and wording')
  check(events.text.includes('App parents event') && !events.text.includes('App past event'), 'parents-only events too, but not past ones')
  check((await app(`/cedar-ridge/events/app-parents-event-${RUN}`)).json?.url === null, 'a parents-only event opens, with no website address')
  check((await app(`/cedar-ridge/events/${ev.slug}`)).json?.url, 'one event opens')
  const month = await app(`/cedar-ridge/events?month=${mine.firstDay.slice(0, 7)}`)
  check(month.json?.events?.some((e) => e.slug === ev.slug) && month.text.includes('App parents event'), 'a month lists its events')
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
  await make('staff', { school: cedar.id, name: `App Teacher ${RUN}`, role: 'Teacher', phone: '(864) 555-0100', email: 'teacher@example.com', grades: ['g2', 'k'] })
  await make('staff', { school: cedar.id, name: `App Draft Teacher ${RUN}`, role: 'Teacher', _status: 'draft' })
  const staff = await app('/cedar-ridge/staff')
  check(staff.json?.staff?.find((p) => p.name === `App Teacher ${RUN}`)?.phone === '(864) 555-0100', 'staff with phone and email')
  check(staff.json?.staff?.find((p) => p.name === `App Teacher ${RUN}`)?.teaches.join() === 'k,g2', 'and the grades they teach')
  check(!staff.text.includes('App Draft Teacher'), 'no draft staff')
  const withPhoto = staff.json?.staff?.find((p) => p.photo)
  if (withPhoto) check((await fetch(withPhoto.photo.medium)).status === 200, 'staff photos open from their full address')

  console.log('\nLeft out of the app')
  const admissions = await make('news-categories', { school: cedar.id, name: `App admissions ${RUN}`, slug: `app-admissions-${RUN}`, generateSlug: false, _status: undefined })
  const lead = { audience: 'public', hideFromApp: true }
  await make('news', { school: cedar.id, title: `App openhouse news ${RUN}`, date: at(1), categories: [admissions.id], ...lead })
  const tour = await make('events', { school: cedar.id, title: `App openhouse event ${RUN}`, startsAt: at(2), ...lead })
  await ann('App openhouse bar', { hideFromApp: true })
  for (const kind of ['news', 'events', 'announcements']) check(!(await app(`/cedar-ridge/${kind}`)).text.includes('openhouse'), `${kind}: what staff leave out isn't there`)
  check((await app(`/cedar-ridge/events/${tour.slug}`)).status === 404, '… nor by its address')
  check(!(await app('/cedar-ridge/news')).json.categories.some((c) => c.slug === admissions.slug), 'a topic with nothing in the app is not offered')
  check((await (await fetch(`${BASE}/api/events?where[slug][equals]=${tour.slug}`)).json()).docs?.length === 1, 'the website still has it')

  console.log('\nGrades')
  await make('news', { school: cedar.id, title: `App second grade ${RUN}`, date: at(1), audience: 'public', grades: ['g2'] })
  await make('events', { school: cedar.id, title: `App second grade trip ${RUN}`, startsAt: at(2), audience: 'public', grades: ['g2', 'g3'] })
  await ann('Second grade bar', { style: 'urgent', grades: ['g2'], alertPhones: false })
  for (const kind of ['news', 'events', 'announcements']) {
    const seen = async (q) => (await app(`/cedar-ridge/${kind}${q}`)).text
    check((await seen('')).toLowerCase().includes('second grade'), `${kind}: no grades picked shows everything`)
    const [k, g2] = [await seen('?grades=k'), await seen('?grades=k,g2')]
    const everyone = { news: 'App news', events: 'App event', announcements: 'Urgent bar' }[kind]
    check(!k.toLowerCase().includes('second grade') && k.includes(everyone), `${kind}: other grades' items are left out, whole-school ones stay`)
    check(g2.toLowerCase().includes('second grade') && g2.includes(everyone), `${kind}: a picked grade's items show`)
  }

  console.log('\nFor Families')
  const settings = (await api('GET', `/school-settings?where[school][equals]=${harbor.id}&depth=0`)).json.docs[0]
  const before = { parentLinks: settings.parentLinks, gradesOffered: settings.gradesOffered ?? [] }
  try {
    await api('PATCH', `/school-settings/${settings.id}`, {
      _status: 'published',
      gradesOffered: ['g2', 'k'],
      parentLinks: [{ heading: `Guides ${RUN}`, links: [{ label: 'Lunch menu', icon: 'document', description: 'January', link: { type: 'url', url: 'https://example.org/menu.pdf' } }, { label: 'Trick', icon: 'document', link: { type: 'url', url: 'javascript:alert(1)' } }] }],
    })
    const h = (await app('/harbor-oaks')).json
    const group = h?.families?.find((g) => g.heading === `Guides ${RUN}`)
    check(group?.links.length === 1 && group.links[0].label === 'Lunch menu' && group.links[0].detail === 'January', 'Parent resources come with the code')
    check(h?.grades?.map((g) => g.value).join() === 'k,g2', "the school's grades, youngest first")
    check(!(await (await fetch(`${BASE}/api/school-settings?where[school][equals]=${harbor.id}`)).text()).includes(`Guides ${RUN}`), '… and still not from the public API')
  } finally {
    await api('PATCH', `/school-settings/${settings.id}`, { _status: 'published', ...before })
  }

  console.log('\nPhone alerts')
  const pushed = []
  let down = false
  const expo = createServer((req, res) => {
    let raw = ''
    req.on('data', (d) => (raw += d)).on('end', () => {
      const messages = JSON.parse(raw)
      if (down) return res.writeHead(503).end()
      // As Expo does: one phone from some other app spoils the whole request.
      if (messages.length > 1 && messages.some((m) => m.to.includes('[foreign'))) return res.writeHead(400).end('{}')
      pushed.push(...messages)
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ data: messages.map((m) => (m.to.includes('gone') ? { status: 'error', details: { error: 'DeviceNotRegistered' } } : { status: 'ok', id: `t-${m.to}` })) }))
    })
  })
  await new Promise((done, bad) => expo.on('error', bad).listen(8799, done))
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const tok = (n) => `ExponentPushToken[${n}-${RUN}-0000000]`
  const device = (slug, body, method = 'POST') => app(`/${slug}/device`, {}, { method, body: JSON.stringify(body) })
  const phones = [['k', 'cedar-ridge', ['k']], ['g2', 'cedar-ridge', ['g2']], ['all', 'cedar-ridge', []], ['gone', 'cedar-ridge', []], ['harbor', 'harbor-oaks', []]]
  try {
    for (const [n, slug, grades] of phones) check((await device(slug, { token: tok(n), platform: 'ios', grades })).status === 200, `a phone signs up (${n})`)
    check((await device('K7QMZZZZ', { token: tok('x') })).status === 401, 'not without a code')
    check((await device('cedar-ridge', { token: 'nonsense' })).status === 400, 'not with a made-up address')
    await device('cedar-ridge', { token: tok('all'), platform: 'ios', grades: [] })
    const status = async (q = '') => (await api('GET', `/announcements/alert-status?school=${cedar.id}${q}`)).json
    check((await status()).phones === 4 && (await status('&grades=g2')).phones === 3, 'counted once each, and by grade')
    check((await api('GET', '/app-devices')).status === 403, 'nobody can list phones')

    const got = () => pushed.map((m) => m.to.match(/\[(\w+)-/)[1]).sort().join()
    const settle = async () => (await wait(2500), got())
    const urgent = (title, extra) => ann(title, { style: 'urgent', message: 'Stay home.', ...extra })
    await ann('Plain news')
    await urgent('Draft closing', { _status: 'draft' })
    await urgent('Later closing', { startsAt: at(1) })
    await urgent('Quiet closing', { alertPhones: false })
    await urgent('Closing pop-up', { display: 'popup' })
    await urgent('Left out closing', { hideFromApp: true })
    check((await settle()) === '', 'no alert for standard, draft, later, unticked or pop-up ones')
    const snow = await urgent('Snow day', { endsAt: at(1) })
    check((await settle()) === 'all,g2,gone,k', "publishing an urgent one alerts that school's phones only")
    check(pushed[0]?.title.includes('Cedar Ridge') && pushed[0].title.includes('Snow day') && pushed[0].body === 'Stay home.', 'it says which school and what')
    const after = await status(`&id=${snow.id}`)
    check(after.last?.status === 'sent' && after.last.sent === 3, 'staff see that it went, and to how many')
    check(after.phones === 3, 'a phone that deleted the app is dropped')
    await api('PATCH', `/announcements/${snow.id}`, { message: 'Stay warm.', endsAt: at(2), _status: 'published' })
    await Promise.all([1, 2, 3].map((n) => api('PATCH', `/announcements/${snow.id}`, { message: `Stay warm ${n}.`, _status: 'published' })))
    check((await settle()) === 'all,g2,gone,k', "changing it doesn't alert again")
    pushed.length = 0
    await api('PATCH', `/announcements/${snow.id}`, { _status: 'draft' })
    check((await settle()) === '', 'taking it down sends nothing')
    await api('PATCH', `/announcements/${snow.id}`, { message: 'Early dismissal.', _status: 'published' })
    check((await settle()) === 'all,g2,k' && pushed[0].body === 'Early dismissal.', 'using it again after taking it down alerts again')
    pushed.length = 0
    const noEnd = await urgent('No end closing', {})
    await settle()
    await api('PATCH', `/announcements/${noEnd.id}`, { endsAt: at(-0.001), startsAt: at(-1), _status: 'published' })
    await settle()
    pushed.length = 0
    await api('PATCH', `/announcements/${noEnd.id}`, { startsAt: at(-0.0005), endsAt: null, _status: 'published' })
    check((await settle()) === 'all,g2,k', '… and so does one that had no end date, ended early, then used again')

    pushed.length = 0
    down = true
    const missed = await urgent('Missed closing')
    await wait(8000)
    check((await status(`&id=${missed.id}`)).last?.status === 'failed', 'when Expo is down staff are told')
    down = false
    await api('POST', `/announcements/${missed.id}/alert-retry`)
    check((await settle()) === 'all,g2,k' && (await status(`&id=${missed.id}`)).last?.sent === 3, '"Send to the rest" reaches the ones it missed')
    await api('POST', `/announcements/${missed.id}/alert-retry`)
    check((await settle()) === 'all,g2,k', '… once')

    pushed.length = 0
    await device('cedar-ridge', { token: tok('foreign'), platform: 'ios', grades: [] })
    await urgent('Mixed closing')
    check((await settle()).split(',').filter((x) => x !== 'foreign').join() === 'all,g2,k', "one bad address doesn't stop the others")
    await device('nobody', { token: tok('foreign') }, 'DELETE')

    pushed.length = 0
    await urgent('Second grade closing', { grades: ['g2'] })
    check((await settle()) === 'all,g2', 'a grade alert skips phones that picked other grades')
    pushed.length = 0
    await device('harbor-oaks', { token: tok('k'), platform: 'ios', grades: [] })
    check((await device('nobody', { token: tok('all') }, 'DELETE')).status === 200, 'a phone can stop alerts without a code')
    await urgent('Second closing')
    check((await settle()) === 'g2', 'a phone that switched schools or stopped gets nothing more from this one')

    // An alert from Banner Connect: phones once, whatever happens to it here.
    pushed.length = 0
    const cid = crypto.randomUUID()
    let sentThere = { version: 1, title: `Ice ${RUN}`, message: 'Stay home.', grades: [], startsAt: at(0), endsAt: at(1), down: false }
    const there = createServer((_, res) => res.setHeader('Content-Type', 'application/json').end(JSON.stringify({ alert: sentThere })))
    await new Promise((r) => there.listen(8798, r))
    const tell = async () => (await app('/cedar-ridge/alert', {}, { method: 'POST', body: JSON.stringify({ id: cid }) })).json
    try {
      await tell()
      check((await settle()) === 'g2' && (await tell()).phones?.sent === 1, 'an alert from Banner Connect reaches phones, and says how many')
      sentThere = { ...sentThere, version: 2, title: `Icy ${RUN}`, endsAt: null }
      await tell()
      const [d] = (await api('GET', `/announcements?where[connectId][equals]=${cid}&depth=0`)).json.docs
      made.push(['announcements', d.id])
      await api('PATCH', `/announcements/${d.id}`, { _status: 'draft' })
      sentThere = { ...sentThere, version: 3 }
      await tell()
      check((await settle()) === 'g2', '… and never a second time')
    } finally {
      there.close()
    }
  } finally {
    for (const [n] of phones) await device('nobody', { token: tok(n) }, 'DELETE')
    expo.close()
  }

  console.log('\nAlerts from Banner Connect')
  {
    const id = crypto.randomUUID()
    let alert = null
    let asked = []
    let race = null
    const connect = createServer((req, res) => {
      asked.push([req.url, req.headers.authorization])
      const now = alert
      if (race) [alert, race] = [race, null] // changed right after we read it
      res.writeHead(now ? (typeof now === 'number' ? now : 200) : 404, { 'Content-Type': 'application/json' }).end(JSON.stringify({ alert: now }))
    })
    await new Promise((r) => connect.listen(8798, r))
    const poke = async (body = { id }, slug = 'cedar-ridge') => app(`/${slug}/alert`, {}, { method: 'POST', body: JSON.stringify(body) })
    const bars = async (slug = 'cedar-ridge') => (await app(`/${slug}/announcements`)).json.announcements.filter((a) => a.fromConnect)
    const mine = async () => (await api('GET', `/announcements?where[connectId][equals]=${id}&depth=0`)).json.docs
    const base = { version: 1, title: `Closed ${RUN}`, message: 'Icy roads.', grades: ['2', 'PK'], startsAt: at(0.01), endsAt: at(1), down: false }
    try {
      check((await poke()).status === 404 && (await poke({ id: 'x' })).status === 404 && (await poke({})).status === 404, 'nothing goes up unless Banner Connect has it')
      check((await poke({ id }, 'K7QMZZZZ')).status === 401, 'not without a code')
      alert = base
      const invented = await poke({ id, title: 'Made up', alert: { ...base, title: 'Made up' } })
      check(invented.json?.version === 1 && invented.json.showing === true, 'an alert goes up')
      check(asked.every(([url, auth]) => url === `/api/app/alert/${cedar.sharedId}/${id}` && auth === `School ${codes['cedar-ridge']}`), "read from Banner Connect, for this school")
      const [bar] = await bars()
      check(bar?.title === base.title && bar.style === 'urgent' && bar.message === 'Icy roads.', "with Banner Connect's words, not the request's")
      const [doc] = await mine()
      made.push(['announcements', doc?.id])
      check(doc?.grades.join() === 'ps,pk,g2' && doc.alertPhones && doc._status === 'published' && new Date(doc.startsAt) <= new Date(), 'for its grades, on phones too, starting now')
      check((await bars('harbor-oaks')).length === 0, 'not at another school')
      alert = { ...base, version: 2, title: `Delay ${RUN}`, message: '', endsAt: null }
      // Someone has it open here, with changes that aren't published and wouldn't pass.
      await api('PATCH', `/announcements/${doc.id}?draft=true&autosave=true`, { title: 'Half done', showOn: 'pages', pages: [], button: { label: 'Go', link: { type: 'url', url: 'https://example.org' } }, _status: 'draft' })
      check((await poke()).json?.version === 2 && (await bars())[0]?.title === `Delay ${RUN}` && (await bars())[0].button === null && (await mine()).length === 1, "a change is used, without anyone's unfinished edits")
      race = { ...alert, version: 4, title: `Two-hour delay ${RUN}` }
      alert = { ...alert, version: 3 }
      check((await poke()).json?.version === 4 && (await bars())[0]?.title === `Two-hour delay ${RUN}`, 'changed again meanwhile: the newest one wins')
      alert = { ...alert, version: 2, title: 'Old' }
      await poke()
      check((await bars())[0]?.title === `Two-hour delay ${RUN}`, '… even when an older one arrives late')
      await api('PATCH', `/announcements/${doc.id}?draft=true&autosave=true`, { title: '', _status: 'draft' })
      alert = { ...base, version: 5, down: true }
      check((await poke()).json?.showing === false && (await bars()).length === 0, 'taking it down takes it down, with a draft open too')
      check((await api('PATCH', `/announcements/${doc.id}`, { title: 'Back', _status: 'published' })).status === 400 && (await bars()).length === 0, "nobody can put it back from here")

      const second = crypto.randomUUID()
      alert = { ...base, title: `Second ${RUN}` }
      await poke({ id: second })
      const [two2] = (await api('GET', `/announcements?where[connectId][equals]=${second}&depth=0`)).json.docs
      made.push(['announcements', two2.id])
      await api('PATCH', `/announcements/${two2.id}`, { _status: 'draft', connectId: null, connectVersion: 0 })
      alert = { ...alert, version: 2, posted: true }
      check((await poke({ id: second })).json?.showing === false && (await bars()).length === 0, 'one taken down here stays down when its words change')
      await api('DELETE', `/announcements/${two2.id}`)
      alert = { ...alert, version: 3 }
      check((await poke({ id: second })).json?.showing === false && (await bars()).length === 0, '… and one deleted here stays gone')
      const third = crypto.randomUUID()
      alert = { ...base, title: `Third ${RUN}` }
      await poke({ id: third })
      const [doc3] = (await api('GET', `/announcements?where[connectId][equals]=${third}&depth=0`)).json.docs
      made.push(['announcements', doc3.id])
      await api('PATCH', `/schools/${cedar.id}`, { inApp: false })
      alert = { ...alert, version: 2, down: true }
      const off = await poke({ id: third })
      await api('PATCH', `/schools/${cedar.id}`, { inApp: true })
      check(off.json?.showing === false && (await bars()).length === 0, 'it comes down even when the app was turned off')
      alert = { ...base, version: 9, title: `Later ${RUN}` }
      alert = 500
      check((await poke()).status === 502, 'Banner Connect trouble: try later')
      alert = 401
      check((await poke()).status === 409, '… and not linked says so')
      const both = crypto.randomUUID()
      alert = { ...base, title: `Twice ${RUN}` }
      const two = await Promise.all([poke({ id: both }), poke({ id: both })])
      const docs = (await api('GET', `/announcements?where[connectId][equals]=${both}&depth=0`)).json.docs
      for (const d of docs) made.push(['announcements', d.id])
      check(two.every((r) => r.status === 200) && docs.length === 1, 'asked twice at once: one bar')
      check(!(await (await fetch(`${BASE}/api/announcements?limit=50`)).text()).includes(both), "visitors can't read its Banner Connect ID")
    } finally {
      connect.close()
    }
  }

  console.log('\nThis Week')
  {
    let answer = { status: 200, body: { thisWeek: null } }
    const asked = []
    const connect = createServer((req, res) => {
      asked.push([req.url, req.headers.authorization])
      res.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer.body))
    })
    await new Promise((r) => connect.listen(8798, r))
    try {
      const get = (query = '') => app(`/cedar-ridge/this-week${query}`)
      check((await get()).json?.thisWeek === null, 'nothing sent yet: nothing to show')
      check(asked[0]?.[0] === `/api/app/this-week/${cedar.sharedId}` && asked[0][1] === `School ${codes['cedar-ridge']}`, "asks for this school by its shared ID, with the parent's code")
      const say = (text, href) => [{ runs: [{ t: 'Hi <b>all</b> ' }, { t: text, ...(href ? { href } : {}) }] }, { li: true, runs: [{ t: 'one' }] }, { li: true, runs: [{ t: 'two' }] }]
      const event = (title, grades) => ({ title, time: '8:30 AM', place: null, grades })
      answer.body.thisWeek = {
        label: 'January 4 to 8',
        week: '2027-01-04',
        sentAt: '2027-01-01T20:00:00Z',
        secret: 'not for phones',
        parts: [
          { name: 'Dr. Hayes', about: 'Head of School', grades: [], lines: say('here', 'https://example.org/?a=1&b="2"') },
          { name: 'Mrs. Carter', about: '', grades: ['2'], lines: say('there', 'javascript:alert(1)') },
          { name: 'Miss Joy', about: '', grades: ['PK'], lines: say('x') },
        ],
        todos: [{ title: 'Form', url: 'javascript:alert(1)', dueOn: '2027-01-06', grades: ['K', '2'] }],
        days: [
          { day: '2027-01-04', events: [event('Chapel', []), event('Trip', ['12'])], lunch: '' },
          { day: '2027-01-05', events: [event('Senior day', ['12'])], lunch: '' },
        ],
      }
      const all = await get()
      const w = all.json?.thisWeek
      check(w?.parts.length === 3 && w.days.length === 2 && w.label === 'January 4 to 8', 'no grades picked: all of it')
      check(w?.parts[0].html.startsWith('<p>Hi &lt;b&gt;all&lt;/b&gt; <a href="https://example.org/?a=1&amp;b=') && w.parts[0].html.endsWith('<ul><li>one</li><li>two</li></ul>'), "a teacher's words can't carry code, and dashes are a list")
      check(!/javascript:|secret|not for phones/.test(all.text), 'unsafe links and fields we don\u2019t know are left out')
      check(w?.parts[2].grades.join() === 'Pre-K' && w.todos[0].grades.join() === 'Kindergarten,2nd Grade', "grades in the website's words")
      const second = (await get('?grades=g2')).json?.thisWeek
      check(second?.parts.map((p) => p.name).join() === 'Dr. Hayes,Mrs. Carter' && second.days.length === 1 && second.days[0].events.length === 1, 'picked grades: theirs and the whole school')
      check((await get('?grades=ps')).json?.thisWeek?.parts.map((p) => p.name).join() === 'Dr. Hayes,Miss Joy', 'Preschool sees Pre-K')
      const count = asked.length
      check((await app('/K7QMZZZZ/this-week')).status === 401 && asked.length === count, 'a wrong code never reaches Banner Connect')
      answer = { status: 401, body: {} }
      check((await get()).json?.thisWeek === null, 'a school not set up there just has none')
      answer = { status: 500, body: {} }
      check((await get()).status === 502 && (await app('/cedar-ridge')).status === 200, "when Banner Connect is down the phone is told, and the rest works")
    } finally {
      connect.close()
    }
  }

  console.log('\nA parent signed in')
  {
    let answer = { status: 200, body: {} }
    const asked = []
    const connect = createServer((req, res) => {
      let body = ''
      req.on('data', (d) => (body += d)).on('end', () => {
        asked.push({ to: `${req.method} ${req.url}`, school: req.headers.authorization, token: req.headers['x-family-token'], body })
        res.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer.body))
      })
    })
    await new Promise((r) => connect.listen(8798, r))
    try {
      const token = 'a'.repeat(64)
      const go = async (method, path = '', { code = codes['cedar-ridge'], headers = {}, body, part = 'family' } = {}) => {
        const res = await fetch(`${BASE}/api/app/v1/${part}${path}`, { method, headers: { Authorization: `School ${code}`, ...headers }, body: body && JSON.stringify(body) })
        const text = await res.text()
        return { status: res.status, text, json: text ? JSON.parse(text) : null, cache: res.headers.get('cache-control') }
      }
      const at = `/api/app/family/${cedar.sharedId}`
      answer.body = { ok: true, emailOff: true, secret: 1 }
      const sent = await go('POST', '/code', { body: { email: 'mom@example.org' } })
      check(sent.status === 200 && sent.text === '{"ok":true,"emailOff":true}' && asked[0].to === `POST ${at}/code` && asked[0].body.includes('mom@example.org') && asked[0].school === `School ${codes['cedar-ridge']}`, "asks for a code with the school's own code")
      answer = { status: 400, body: { error: 'wrong_code' } }
      const wrong = await go('POST', '/sign-in', { body: { email: 'x', code: '1' } })
      check(wrong.status === 400 && wrong.json.error === 'wrong_code', 'a wrong code says so')
      answer = { status: 200, body: { token } }
      check((await go('POST', '/sign-in', { body: {} })).json?.token === token, 'a right one gives the phone its token')
      const item = { id: '1', kind: 'sign', title: 'Zoo', url: null, dueOn: '2027-01-08', done: false, lines: [{ runs: [{ t: '<i>Hi</i>' }] }], children: [{ firstName: 'Ella', yes: null }], mine: [], left: 0, page: 'https://connect.example.org/family/x#1' }
      answer = { status: 200, body: { email: 'mom@example.org', today: '2027-01-04', toDo: [item, { ...item, id: '2', page: 'javascript:alert(1)' }] } }
      const list = await go('GET', '', { headers: { 'X-Family-Token': token } })
      check(list.json?.toDo.length === 1 && list.json.toDo[0].children.join() === 'Ella' && list.json.toDo[0].html === '<p>&lt;i&gt;Hi&lt;/i&gt;</p>' && asked.at(-1).token === token, 'their list, with nothing unsafe in it')
      check(/no-store/.test(list.cache ?? ''), 'never kept by a cache')
      check(list.json.toDo[0].answer === null && list.json.children.length === 0, 'a Banner Connect without answers in the app still works')
      const full = { ...item, url: 'https://example.org/form', family: 'f', words: 'w', spots: [], children: [{ id: 'c', firstName: 'Ella', yes: null, signedBy: null }] }
      answer = { status: 200, body: { email: 'mom@example.org', today: '2027-01-04', toDo: [full], children: [{ firstName: 'Ella', grade: '2' }, { firstName: 'Ty', grade: 'PK' }] } }
      const now = (await go('GET', '', { headers: { 'X-Family-Token': token } })).json
      check(now.children[0].grades.join() === 'g2' && now.children[0].grade === '2nd Grade' && now.children[1].grades.join() === 'ps,pk' && now.children[1].grade === 'Pre-K', "their children's grades, in our words")
      check(now.toDo[0].answer.words === 'w' && now.toDo[0].answer.children[0].id === 'c' && now.toDo[0].url === 'https://example.org/form', 'what the app needs to answer')
      answer = { status: 200, body: { ok: true, secret: 1 } }
      const said = await go('POST', '/answer', { headers: { 'X-Family-Token': token }, body: { family: 'f', id: '1', said: { done: true } } })
      check(said.text === '{"ok":true}' && asked.at(-1).to === `POST ${at}/answer` && asked.at(-1).token === token && JSON.parse(asked.at(-1).body).said.done === true, 'an answer is passed on')
      answer = { status: 422, body: { error: 'answer', message: 'Full.' } }
      const no = await go('POST', '/answer', { headers: { 'X-Family-Token': token }, body: {} })
      check(no.status === 422 && no.json.message === 'Full.', "and why it couldn't be saved")
      await go('GET', '', { headers: { 'X-Family-Token': 'x y' } })
      check(asked.at(-1).token === undefined, 'only a real token is passed on')
      answer = { status: 403, body: { error: 'signed_out' } }
      check((await go('GET')).status === 403, 'signed out is told apart')
      answer = { status: 401, body: { error: 'code' } }
      check((await go('GET')).status === 409, "a school not set up there isn't mistaken for a wrong school code")
      answer = { status: 500, body: {} }
      check((await go('GET')).status === 502, 'Banner Connect down: try later')
      const n = asked.length
      check((await go('GET', '', { code: 'K7QMZZZZ' })).status === 401 && (await go('POST', '')).status === 404 && (await go('POST', '/code/x')).status === 404 && (await go('GET', '/code')).status === 404 && asked.length === n, 'wrong school code and other addresses never reach Banner Connect')

      const signed = { part: 'classes', headers: { 'X-Family-Token': token } }
      const classesAt = `/api/app/classes/${cedar.sharedId}`
      answer = { status: 200, body: { on: true, teach: 'https://connect.example.org/teach/x', secret: 1 } }
      check((await go('GET', '', { part: 'classes' })).text === '{"on":true,"teach":"https://connect.example.org/teach/x"}', 'signed out: only that the school has classes, and where teachers post')
      answer = { status: 401, body: {} }
      check((await go('GET', '', { part: 'classes' })).json?.on === false && (await go('GET', '', signed)).status === 409, 'a school not set up there has no classes')
      const party = { id: 'e', classes: ['c', 'gone'], title: 'Class Party', lines: [{ runs: [{ t: '<i>Hi</i>' }] }], text: 'Bring a snack', place: 'Room 4', firstDay: '2027-01-08', lastDay: '2027-01-08', startsAt: '2027-01-08T18:00:00.000Z', endsAt: null }
      const cal = { timezone: 'America/New_York', grades: ['2'], classes: [{ id: 'c', name: '2nd Grade' }], events: [party, { ...party, id: 'camp', title: 'Camp', startsAt: null, lastDay: '2027-01-10' }] }
      answer = { status: 200, body: { ...cal, secret: 1 } }
      const days = await go('GET', '/events', signed)
      check(days.json?.events[0].classes.join() === '2nd Grade' && days.json.events[0].html === '<p>&lt;i&gt;Hi&lt;/i&gt;</p>' && !days.json.events[0].allDay && days.json.events[1].allDay && days.json.grades.join() === 'g2' && !/secret/.test(days.text) && asked.at(-1).to === `GET ${classesAt}/events` && asked.at(-1).token === token, "what's on their children's class calendars")
      const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString()
      await make('events', { school: cedar.id, title: `Out ${RUN}`, startsAt: inDays(3), allDay: true, noSchool: true, audience: 'parents' })
      check((await app('/cedar-ridge/events')).json?.events.find((e) => e.title === `Out ${RUN}`)?.noSchool === true, 'the app is told when school is out')
      const file = { id: 'f', name: 'a.jpg', photo: true, url: 'https://connect.example.org/class-file/1', path: 'secret' }
      const post = { id: 'p', classId: 'c', title: 'Zoo', lines: [{ runs: [{ t: '<i>Hi</i>' }] }], commentsOn: true, author: 'Mrs. Carter', at: '2027-01-04T15:00:00.000Z', files: [file, { ...file, url: 'javascript:alert(1)' }], faces: [{ id: 'love', emoji: '\u2764\ufe0f', label: 'Love', count: 1 }], mine: 'love', comments: [{ id: 'x', name: 'Mom', body: 'Fun', at: '2027-01-04T15:00:00.000Z', mine: true, personId: 'secret' }] }
      answer = { status: 200, body: { timezone: 'America/New_York', children: [{ id: 'k', firstName: 'Ella', grade: '2', classes: ['c'] }], classes: [{ id: 'c', name: '2nd Grade', teachers: ['Mrs. Carter'] }], more: false, posts: [post] } }
      const feed = await go('GET', '?before=2027-01-05T00:00:00.000Z', signed)
      check(feed.json?.posts[0].html === '<p>&lt;i&gt;Hi&lt;/i&gt;</p>' && feed.json.posts[0].files.length === 1 && feed.json.children[0].grade === '2nd Grade' && !/secret|javascript/.test(feed.text), "their children's class posts, with nothing unsafe or extra in them")
      check(asked.at(-1).to === `GET ${classesAt}?before=2027-01-05T00%3A00%3A00.000Z` && asked.at(-1).token === token && /no-store/.test(feed.cache ?? ''), 'older posts are asked for, and never kept by a cache')
      answer = { status: 200, body: { ok: true } }
      const faced = await go('POST', '/react', { ...signed, body: { post: 'p', face: 'love' } })
      check(faced.text === '{"ok":true}' && asked.at(-1).to === `POST ${classesAt}/react` && JSON.parse(asked.at(-1).body).face === 'love', 'an emoji is passed on')
      const undone = await go('DELETE', '/comment', { ...signed, body: { comment: 'x' } })
      check(undone.status === 200 && asked.at(-1).to === `DELETE ${classesAt}/comment` && JSON.parse(asked.at(-1).body).comment === 'x', 'taking back a comment says which one')
      answer = { status: 429, body: { error: 'too_many' } }
      check((await go('POST', '/comment', { ...signed, body: { post: 'p', body: 'Hi' } })).status === 429, "a comment that couldn't be saved says why")
      const work = { id: 'h', classId: 'c', title: 'Read', lines: [], due: '2027-01-08', author: 'Mrs. Carter', files: [file, { ...file, url: 'javascript:alert(1)' }], secret: 1 }
      answer = { status: 200, body: { timezone: 'America/New_York', children: [], classes: [], more: false, posts: [{ ...post, due: '2027-01-08' }], homework: [work], messages: { on: true, unread: 2, secret: 1 } } }
      const busy = await go('GET', '', signed)
      check(busy.json?.homework[0].due === '2027-01-08' && busy.json.homework[0].files.length === 1 && busy.json.posts[0].due === '2027-01-08' && busy.json.messages.unread === 2 && !/secret|javascript/.test(busy.text), "homework, and how many messages wait")
      check(feed.json.homework.length === 0 && feed.json.messages.on === false && feed.json.posts[0].due === null, 'an older Banner Connect has neither')
      const line = { body: 'Hello', at: '2027-01-04T15:00:00.000Z', mine: false, personId: 'secret' }
      answer = { status: 200, body: { timezone: 'America/New_York', teachers: [{ id: 't', name: 'Mrs. Carter', email: 'secret', classes: ['2nd Grade'], canWrite: true, unread: 1, last: line }] } }
      const teachersSeen = await go('GET', '/messages', signed)
      check(teachersSeen.json?.teachers[0].last.body === 'Hello' && !/secret/.test(teachersSeen.text) && asked.at(-1).to === `GET ${classesAt}/messages` && /no-store/.test(teachersSeen.cache ?? ''), 'their teachers, with nothing extra')
      answer = { status: 200, body: { timezone: 'America/New_York', teacher: { id: 't', name: 'Mrs. Carter', email: 'secret', classes: [] }, canWrite: true, messages: [{ ...line, id: 'm', name: 'Mrs. Carter' }] } }
      const talk = await go('GET', '/messages?with=t%26x&before=1', signed)
      check(talk.json?.messages[0].name === 'Mrs. Carter' && !/secret/.test(talk.text) && asked.at(-1).to === `GET ${classesAt}/messages?with=t%26x`, 'one conversation is asked for by teacher')
      answer = { status: 200, body: { ok: true } }
      const long = '"\n'.repeat(750)
      check((await go('POST', '/messages', { ...signed, body: { to: 't', body: long } })).text === '{"ok":true}' && JSON.parse(asked.at(-1).body).body === long, 'the longest message arrives whole')
      const seen = asked.length
      check((await go('GET', '', { part: 'classes', code: 'K7QMZZZZ' })).status === 401 && (await go('POST', '', signed)).status === 404 && (await go('GET', '/react', signed)).status === 404 && asked.length === seen, 'class posts need the school code too')
    } finally {
      connect.close()
    }
  }

  console.log('\nPages with forms, for Banner Connect')
  {
    const key = `${RUN}`.padEnd(32, 'a')
    const [mine] = (await api('GET', `/forms?where[school][equals]=${cedar.id}&limit=1&depth=0`)).json.docs
    const connect = (connectForm) => ({ blockType: 'b61Form', source: 'connect', connectForm })
    const page = (name, sections, more = {}) => make('pages', { title: `${name} ${RUN}`, slug: `${name}-${RUN}`, generateSlug: false, school: cedar.id, sections, ...more })
    await page('own', [{ blockType: 'b61Form', form: mine.id }])
    await page('theirs', [{ blockType: 'b61Section', content: [connect(`https://app.banner61.com/f/${key}?x=1`)] }])
    await page('unfinished', [connect(`https://app.banner61.com/f/${key}`)], { _status: 'draft' })
    const bad = await api('POST', '/pages', { title: 'x', slug: `bad-${RUN}`, generateSlug: false, school: cedar.id, _status: 'published', sections: [connect('https://example.org/')] })
    check(bad.status === 400, "a link that isn't a Banner Connect form is refused")
    const shown = await (await fetch(`${BASE}/next/school/cedar-ridge?to=/theirs-${RUN}`, { redirect: 'manual' }).then((r) => fetch(`${BASE}/theirs-${RUN}`, { headers: { cookie: (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ') } }))).text()
    check(shown.includes(`data-banner-connect-form="${key}"`), "the form's key is in the page, where the nightly check looks")

    const was = { domains: cedar.domains ?? [], inApp: cedar.inApp }
    try {
      await api('PATCH', `/schools/${cedar.id}`, { domains: [] })
      check((await app('/cedar-ridge/forms')).json?.pages.length === 0, 'none for a school with no address of its own')
      await api('PATCH', `/schools/${cedar.id}`, { domains: [{ domain: `forms-${RUN}.example.org` }], inApp: false })
      const got = await app('/cedar-ridge/forms')
      const at = (name) => got.json?.pages.find((p) => p.url === `https://forms-${RUN}.example.org/${name}-${RUN}`)
      check(got.status === 200 && at('own')?.forms[0].connect === null && at('own').forms[0].name === mine.title, "the website's own forms, by name, also when the app is off")
      check(at('theirs')?.forms[0].connect === key, 'a Banner Connect form by its key, inside a section too')
      check(!at('unfinished') && !/emailTo|submissionData/.test(got.text), 'no drafts, and nothing about answers or emails')
      check((await app('/K7QMZZZZ/forms')).status === 401 && (await app('/cedar-ridge/forms/x')).status !== 200, "not without the school's code")
    } finally {
      await api('PATCH', `/schools/${cedar.id}`, was)
    }
  }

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
