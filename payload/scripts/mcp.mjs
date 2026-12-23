// Checks the MCP connector at /api/mcp (src/mcp):
//   - no key / wrong key is refused; a key works from the header or ?key=
//   - only switched-on tools are listed, and the list stays small
//   - page and news edits through MCP are saved as drafts: the live version
//     doesn't change until someone publishes
//   - no delete tools; private collections (users, form answers) aren't offered
//   - publish: off on a key unless switched on; publishes named drafts; a
//     site-wide publish lists with a code first and holds back [bracketed] drafts.
//     Publishing is only tested on the throwaway MCP Test Academy site.
//   - Publish all on a school's admin page (/api/schools/:id/unpublished and
//     /publish-all): admins only, a code naming what was listed, [bracketed]
//     drafts held back.
//   - only Banner 61 admins can make keys
//
// BASE_URL, SMOKE_EMAIL / SMOKE_PASSWORD (a Banner 61 admin), as the other checks.

const BASE = process.env.BASE_URL || 'http://localhost:3000'
const EMAIL = process.env.SMOKE_EMAIL
const PASSWORD = process.env.SMOKE_PASSWORD

let failed = 0
const ok = (cond, label) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}`)
  if (!cond) failed++
}

const api = async (path, { token, method = 'GET', body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { Authorization: `JWT ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try {
    json = await res.json()
  } catch {}
  return { status: res.status, json }
}

let rpcId = 0
const mcp = async (method, params, { key, inUrl = false } = {}) => {
  const res = await fetch(`${BASE}/api/mcp${inUrl && key ? `?key=${encodeURIComponent(key)}` : ''}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(key && !inUrl ? { Authorization: `Bearer ${key}` } : {}),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  })
  const raw = await res.text()
  const line = raw.split('\n').find((l) => l.startsWith('data: '))
  let json = null
  try {
    json = JSON.parse(line ? line.slice(6) : raw)
  } catch {}
  return { status: res.status, json, size: raw.length }
}
const call = async (key, name, args) => {
  const r = await mcp('tools/call', { name, arguments: args }, { key })
  return r.json?.result?.content?.[0]?.text ?? JSON.stringify(r.json)
}

const login = async (email, password) => (await api('/api/users/login', { method: 'POST', body: { email, password } })).json?.token

const token = await login(EMAIL, PASSWORD)
ok(Boolean(token), 'admin signs in')

// A key with everything switched on except delete (there is no delete).
const KEY = `ci-mcp-key-${Date.now()}-abcdefghijklmnop`
const allOn = {
  schools: { find: true },
  schoolSettings: { find: true, update: true },
  pages: { find: true },
  news: { find: true, create: true, update: true },
  media: { find: true, update: true },
  'payload-mcp-tool': { pageSections: true, createPage: true, updatePage: true, editorLinks: true, uploadPhoto: true, uploadDocument: true, createSchool: true, previewLink: true, previewImage: true, publish: true },
}
const made = await api('/api/payload-mcp-api-keys', {
  token,
  method: 'POST',
  body: { label: 'CI', enableAPIKey: true, apiKey: KEY, ...allOn },
})
ok(made.status === 201, `admin makes an MCP key (${made.status})`)

ok((await mcp('tools/list', {}, {})).status === 401, 'no key: refused')
ok((await mcp('tools/list', {}, { key: 'not-a-real-key' })).status === 401, 'wrong key: refused')

const list = await mcp('tools/list', {}, { key: KEY })
const names = (list.json?.result?.tools ?? []).map((t) => t.name)
ok(names.includes('findPages') && names.includes('updatePage'), `tools listed (${names.length})`)
ok(list.size < 80_000, `tool list stays small (${list.size} bytes)`)
ok(!names.some((n) => /^delete/.test(n)), 'no delete tools')
ok(!names.some((n) => /Users|FormSubmissions|EmailLog|FormUploads/.test(n)), 'no private collections')
ok(!names.includes('findEvents'), 'switched-off collections are not listed')

const viaUrl = await mcp('tools/list', {}, { key: KEY, inUrl: true })
ok(viaUrl.status === 200 && (viaUrl.json?.result?.tools ?? []).length === names.length, 'key in the address works too')

// Pages: an update through MCP is a draft; the live page keeps its title.
const schools = await api('/api/schools?limit=1&sort=id', { token })
const school = schools.json?.docs?.[0]
const pages = await api(`/api/pages?where[school][equals]=${school.id}&where[slug][equals]=home&depth=0&limit=1`, { token })
const home = pages.json?.docs?.[0]
ok(home?._status === 'published', 'demo home page is published')
const out = await call(KEY, 'updatePage', { id: home.id, data: JSON.stringify({ title: 'MCP draft title' }) })
ok(/Draft saved/.test(out), `updatePage saves a draft (${out.slice(0, 80)})`)
const liveAfter = await api(`/api/pages/${home.id}?depth=0`, { token })
ok(liveAfter.json?.title === home.title && liveAfter.json?._status === 'published', 'live page unchanged')
const draftAfter = await api(`/api/pages/${home.id}?depth=0&draft=true`, { token })
ok(draftAfter.json?.title === 'MCP draft title', 'the draft holds the change')

const created = await call(KEY, 'createPage', {
  data: JSON.stringify({ school: school.id, title: 'MCP test page', slug: `mcp-test-${Date.now()}`, sections: [] }),
})
const newId = created.match(/id (\d+)/)?.[1]
ok(Boolean(newId), `createPage makes a page (${created.slice(0, 80)})`)
if (newId) {
  const fresh = await api(`/api/pages/${newId}?depth=0&draft=true`, { token })
  ok(fresh.json?._status === 'draft', 'the new page is a draft, not live')
  const links = await call(KEY, 'editorLinks', { collection: 'pages', id: Number(newId) })
  ok(links.includes(`/admin/collections/pages/${newId}`), 'editorLinks gives the editor address')
}

// News: the generated tool, asked to publish, still saves a draft.
const news = await api(`/api/news?where[school][equals]=${school.id}&where[_status][equals]=published&depth=0&limit=1`, { token })
const post = news.json?.docs?.[0]
if (post) {
  await call(KEY, 'updateNews', { id: String(post.id), title: 'MCP news draft', draft: false })
  const live = await api(`/api/news/${post.id}?depth=0`, { token })
  ok(live.json?.title === post.title && live.json?._status === 'published', 'updateNews with draft:false still leaves the live post alone')
} else ok(false, 'a published demo news post to test with')

// publish: off on a key unless switched on.
const KEY2 = `${KEY}-nopublish`
const made2key = await api('/api/payload-mcp-api-keys', {
  token,
  method: 'POST',
  body: { label: 'CI no publish', enableAPIKey: true, apiKey: KEY2, pages: { find: true } },
})
ok(made2key.status === 201, 'admin makes a second key without touching publish')
const names2 = ((await mcp('tools/list', {}, { key: KEY2 })).json?.result?.tools ?? []).map((t) => t.name)
ok(names2.includes('findPages') && !names2.includes('publish'), 'publish is off unless switched on')
ok(names.includes('publish'), 'publish is listed when switched on')
await api(`/api/payload-mcp-api-keys/${made2key.json?.doc?.id}`, { token, method: 'DELETE' })

const sections = await call(KEY, 'pageSections', {})
ok(/b61Hero/.test(sections), 'pageSections lists the section types')

// uploadPhoto: only public https addresses, real photos, with alt text.
for (const [url, why] of [
  ['http://example.com/a.jpg', 'plain http'],
  ['https://localhost/a.jpg', 'localhost'],
  ['https://127.0.0.1/a.jpg', 'a loopback address'],
  ['https://10.0.0.5/a.jpg', 'a private address'],
  ['https://169.254.169.254/latest/meta-data', 'the cloud metadata address'],
  ['https://[::1]/a.jpg', 'an IPv6 loopback address'],
  ['https://user:pw@example.com/a.jpg', 'an address with a password'],
]) {
  const r = await call(KEY, 'uploadPhoto', { school: school.id, url, alt: 'Test' })
  ok(/Couldn't add the photo/.test(r) && !/Photo added/.test(r), `uploadPhoto refuses ${why}`)
}
ok(/Give alt text/.test(await call(KEY, 'uploadPhoto', { school: school.id, url: 'https://example.com/a.jpg', alt: ' ' })), 'uploadPhoto needs alt text')
const notPhoto = await call(KEY, 'uploadPhoto', { school: school.id, url: 'https://raw.githubusercontent.com/jaytickle52/b61-strapi-mvp/main/payload/package.json', alt: 'Test' })
ok(/isn’t a photo/.test(notPhoto), `uploadPhoto refuses a file that isn't a photo (${notPhoto.slice(0, 80)})`)
const photo = await call(KEY, 'uploadPhoto', {
  school: school.id,
  url: 'https://raw.githubusercontent.com/jaytickle52/b61-strapi-mvp/main/payload/demo-photos/backpack-friends.jpg',
  alt: 'Two students with backpacks',
  credit: 'Test',
})
const photoId = photo.match(/id (\d+)/)?.[1]
ok(Boolean(photoId), `uploadPhoto adds a photo from a public address (${photo.slice(0, 90)})`)
if (photoId) {
  const m = await api(`/api/media/${photoId}?depth=0`, { token })
  ok(String(m.json?.school) === String(school.id) && m.json?.alt === 'Two students with backpacks', 'the photo is in that school\u2019s library with its alt text')
}

// previewImage: shows a photo and its hero crops, and changes nothing.
if (photoId) {
  const r = await mcp('tools/call', { name: 'previewImage', arguments: { media: photoId, focalX: 70, focalY: 20 } }, { key: KEY })
  const content = r.json?.result?.content ?? []
  const images = content.filter((c) => c.type === 'image' && c.mimeType === 'image/jpeg' && c.data?.length > 1000)
  ok(images.length === 2 && /not saved/.test(content[0]?.text ?? ''), `previewImage returns the photo and its crops (${(content[0]?.text ?? JSON.stringify(r.json)).slice(0, 90)})`)
  const after = await api(`/api/media/${photoId}?depth=0`, { token })
  ok(after.json?.focalX !== 70, '… without saving the focal point it tried')
  ok(/media id/.test(await call(KEY, 'previewImage', { media: 'abc' })), 'previewImage needs a media id')
}

// uploadDocument: fonts and PDFs into Documents, from a public address or as base64.
const fontB64 = Buffer.concat([Buffer.from('wOF2', 'latin1'), Buffer.alloc(60, 1)]).toString('base64')
const font = await call(KEY, 'uploadDocument', { school: school.id, title: 'Test font', data: fontB64, filename: 'Test-Bold.woff2' })
const fontId = font.match(/id (\d+)/)?.[1]
ok(Boolean(fontId) && /brandFonts/.test(font), `uploadDocument adds a font from base64 (${font.slice(0, 80)})`)
if (fontId) {
  const d = await api(`/api/documents/${fontId}?depth=0`, { token })
  ok(String(d.json?.school) === String(school.id) && /\.woff2$/.test(d.json?.filename ?? ''), 'the font is in that school’s Documents')
}
ok(/isn’t a WOFF2 font/.test(await call(KEY, 'uploadDocument', { school: school.id, title: 'Fake', data: Buffer.from('not a font at all').toString('base64'), filename: 'fake.woff2' })), 'uploadDocument refuses a file that isn’t really a font')
ok(/isn’t a TTF font/.test(await call(KEY, 'uploadDocument', { school: school.id, title: 'Tiny', data: 'AAA=', filename: 'tiny.ttf' })), 'uploadDocument refuses a tiny fake font cleanly')
ok(/filename/.test(await call(KEY, 'uploadDocument', { school: school.id, title: 'Script', data: Buffer.from('alert(1)').toString('base64'), filename: 'x.js' })), 'uploadDocument refuses kinds Documents doesn’t take')
ok(/either/.test(await call(KEY, 'uploadDocument', { school: school.id, title: 'Nothing' })), 'uploadDocument needs a url or data')
ok(/over 3 MB/.test(await call(KEY, 'uploadDocument', { school: school.id, title: 'Big', data: 'A'.repeat(4_300_000), filename: 'big.pdf' })), 'uploadDocument refuses base64 over 3 MB')
for (const [url, why] of [
  ['https://127.0.0.1/a.pdf', 'a loopback address'],
  ['https://169.254.169.254/latest/meta-data', 'the cloud metadata address'],
  ['http://example.com/a.pdf', 'plain http'],
]) ok(/Couldn't add the document/.test(await call(KEY, 'uploadDocument', { school: school.id, title: 'T', url })), `uploadDocument refuses ${why}`)
const notDoc = await call(KEY, 'uploadDocument', { school: school.id, title: 'T', url: 'https://raw.githubusercontent.com/jaytickle52/b61-strapi-mvp/main/payload/demo-photos/backpack-friends.jpg' })
ok(/isn’t a file Documents takes/.test(notDoc), `uploadDocument refuses a photo by address (${notDoc.slice(0, 80)})`)

// createSchool: a new site with its settings, standard forms and published pages.
// One fixed test site, made once and reused, so repeated runs don't pile up sites (nothing can be deleted over MCP).
const TEST_SLUG = 'mcp-test-academy'
const existing = (await api(`/api/schools?where[slug][equals]=${TEST_SLUG}&depth=0`, { token })).json?.docs?.[0]
let testSchoolId = existing?.id
if (!existing) {
  const made2 = await call(KEY, 'createSchool', { name: 'MCP Test Academy' })
  testSchoolId = made2.match(/id (\d+), slug/)?.[1]
  ok(Boolean(testSchoolId) && made2.includes(`slug ${TEST_SLUG}`), `createSchool adds a site, slug made from the name (${made2.slice(0, 90)})`)
}
if (testSchoolId) {
  const st = await api(`/api/school-settings?where[school][equals]=${testSchoolId}&depth=0`, { token })
  ok(st.json?.docs?.length === 1, 'the new site has its School settings')
  const pg = await api(`/api/pages?where[school][equals]=${testSchoolId}&where[slug][equals]=inquire&depth=0`, { token })
  ok(pg.json?.docs?.[0]?._status === 'published', 'its standard Inquire page is published, not left as a draft')
}
ok(/is taken by/.test(await call(KEY, 'createSchool', { name: 'Anything', slug: TEST_SLUG })), 'createSchool won\u2019t reuse a slug')
const twinName = await call(KEY, 'createSchool', { name: 'MCP Test Academy' })
ok(/is taken by|already a site/.test(twinName) && /slug/.test(twinName), 'createSchool won\u2019t add the same site twice, and says how to add a namesake')
ok(/won.t work as a slug/.test(await call(KEY, 'createSchool', { name: 'Another', slug: 'Bad Slug!' })), 'createSchool checks the slug')
ok(/won.t work as a slug/.test(await call(KEY, 'createSchool', { name: '!!!' })), 'createSchool refuses a name with no letters or numbers')

// createSchool with setup: a Schoolbox site, made once like the one above.
const SETUP_SLUG = 'mcp-setup-academy'
ok(/isn’t an email address/.test(await call(KEY, 'createSchool', { name: 'MCP Bad Email', setup: true, formEmail: 'not-an-email' })), 'createSchool refuses a bad form email')
if (!(await api(`/api/schools?where[slug][equals]=${SETUP_SLUG}&depth=0`, { token })).json?.docs?.[0])
  await call(KEY, 'createSchool', { name: 'MCP Setup Academy', setup: true, formEmail: 'office@example.com, head@example.com', grades: 'K-6, adding 7th in 2028' })
const setupSchool = (await api(`/api/schools?where[slug][equals]=${SETUP_SLUG}&depth=0`, { token })).json?.docs?.[0]
ok(['setup', 'review'].includes(setupSchool?.setupStage), 'createSchool with setup starts the school in Setup')
if (setupSchool) {
  const mine = `where[school][equals]=${setupSchool.id}&depth=0&limit=20`
  const st = (await api(`/api/school-settings?${mine}`, { token })).json?.docs?.[0]
  ok(st?.formRecipients === 'office@example.com, head@example.com' && st?.grades?.startsWith('K-6') && st?.hideFromSearch === true, 'with its form recipients, its grades, and hidden from search')
  const pages = (await api(`/api/pages?${mine}&draft=true`, { token })).json?.docs ?? []
  const starters = pages.filter((p) => ['schedule-a-visit', 'contact', 'inquire', 'apply'].includes(p.slug))
  ok(starters.length === 2 && starters.every((p) => p._status === 'draft' && /visit|contact/.test(p.slug)), 'only the Visit and Contact pages, as drafts')
  const forms = (await api(`/api/forms?${mine}`, { token })).json?.docs ?? []
  const app = forms.find((f) => f.title === 'Application')
  const grades = app?.fields?.find((f) => f.name === 'grade')?.options?.map((o) => o.label) ?? []
  ok(grades[0] === 'Kindergarten' && grades.at(-1) === '6th' && grades.length === 7, `its forms offer only its grades (${grades.join(', ')})`)
  ok(!app?.fields?.some((f) => f.name === 'faith') && !/two school days|family interview/.test(JSON.stringify(forms)), 'its forms promise nothing the school didn’t say')
  const review = await call(KEY, 'previewLink', { school: setupSchool.id, stage: 'review' })
  ok(/is in Review/.test(review) && /setup-preview\?t=/.test(review), 'previewLink can move it to Review and give the link')
  ok((await api(`/api/schools/${setupSchool.id}?depth=0`, { token })).json?.setupStage === 'review', 'and the stage is saved')
  await api(`/api/schools/${setupSchool.id}`, { token, method: 'PATCH', body: { setupStage: 'live' } })
  ok(/can't go back/.test(await call(KEY, 'previewLink', { school: setupSchool.id, stage: 'review' })), 'a Live school is never moved back')
  await api(`/api/schools/${setupSchool.id}`, { token, method: 'PATCH', body: { setupStage: 'setup' } })
}

// publish: only ever on the throwaway test site, never a real school's drafts.
if (testSchoolId) {
  const T = Number(testSchoolId)
  const stamp = Date.now()
  const mk = async (title) => (await call(KEY, 'createPage', { data: JSON.stringify({ school: T, title, slug: `mcp-pub-${stamp}-${title.length}`, sections: [] }) })).match(/id (\d+)/)?.[1]
  const live = async (id) => (await api(`/api/pages/${id}?depth=0`, { token })).json
  const latestDraft = async (id) => (await api(`/api/pages/${id}?depth=0&draft=true`, { token })).json

  const a = await mk('MCP publish test')
  ok(/Published 1 of 1/.test(await call(KEY, 'publish', { collection: 'pages', ids: [a] })), 'publish puts a new draft page live')
  ok((await live(a))?._status === 'published', 'the page is live')
  await call(KEY, 'updatePage', { id: Number(a), data: JSON.stringify({ title: 'MCP publish test, changed' }) })
  ok((await live(a))?.title === 'MCP publish test', 'a later edit is only a draft until published')
  await call(KEY, 'publish', { collection: 'pages', ids: [a] })
  ok((await live(a))?.title === 'MCP publish test, changed', 'publishing again puts the latest draft live')
  ok(/already live/.test(await call(KEY, 'publish', { collection: 'pages', ids: [a] })), 'publishing with nothing new says so')
  ok(/not found/.test(await call(KEY, 'publish', { collection: 'pages', ids: [99999999] })), 'publish says when an item doesn\u2019t exist')
  ok(/Give `collection`/.test(await call(KEY, 'publish', { ids: [a] })), 'publish needs a collection with ids')

  // A whole site: list with a code, publish only what was listed, hold back [bracketed] drafts.
  const b = await mk('MCP plain draft')
  const c = await mk('[Add tuition amounts] MCP')
  const list1 = await call(KEY, 'publish', { school: T })
  const code1 = list1.match(/confirm "([0-9a-f]+)"/)?.[1]
  ok(/Nothing has been published/.test(list1) && Boolean(code1), 'a site-wide publish lists first and gives a confirm code')
  ok(list1.includes(`/pages/${b}`) && /new, never live/.test(list1) && /bracketed notes/.test(list1), 'the list marks new items and [bracketed] drafts')
  ok((await latestDraft(b))?._status === 'draft', 'listing published nothing')
  ok(/doesn’t match/.test(await call(KEY, 'publish', { school: T, confirm: 'not-the-code' })), 'a wrong confirm code publishes nothing')
  await call(KEY, 'updatePage', { id: Number(b), data: JSON.stringify({ title: 'MCP plain draft, edited after listing' }) })
  ok(/doesn’t match/.test(await call(KEY, 'publish', { school: T, confirm: code1 })), 'a code goes stale when something changes after listing')
  ok((await latestDraft(b))?._status === 'draft', 'so nothing was published')
  const code2 = (await call(KEY, 'publish', { school: T })).match(/confirm "([0-9a-f]+)"/)?.[1]
  const done = await call(KEY, 'publish', { school: T, confirm: code2 })
  ok(/published \d+ item/.test(done) && /Held back/.test(done), `a confirmed site-wide publish runs (${done.slice(0, 70)})`)
  ok((await live(b))?.title === 'MCP plain draft, edited after listing', 'the listed draft went live as last edited')
  ok((await latestDraft(c))?._status === 'draft', 'the [bracketed] draft was held back')

  // Publish all, from the school's page in the admin (same rules, over HTTP).
  ok((await api(`/api/schools/${T}/unpublished`)).status === 401, 'Publish all needs a signed-in Banner 61 admin')
  const d = await mk('Publish all draft')
  const l1 = (await api(`/api/schools/${T}/unpublished`, { token })).json
  ok(l1?.items?.some((i) => String(i.id) === String(d)) && l1.ready > 0 && Boolean(l1.code), 'Publish all lists the school’s drafts with a code')
  ok(l1?.items?.some((i) => String(i.id) === String(c) && i.bracketed), 'and marks the [bracketed] one')
  const wrong = await api(`/api/schools/${T}/publish-all`, { token, method: 'POST', body: { confirm: 'nope' } })
  ok(wrong.status === 409 && (await latestDraft(d))?._status === 'draft', 'a wrong code publishes nothing')
  await call(KEY, 'updatePage', { id: Number(d), data: JSON.stringify({ title: 'Publish all draft, changed' }) })
  const stale = await api(`/api/schools/${T}/publish-all`, { token, method: 'POST', body: { confirm: l1.code } })
  ok(stale.status === 409, 'a change after listing makes the code stale')
  const l2 = (await api(`/api/schools/${T}/unpublished`, { token })).json
  const all = await api(`/api/schools/${T}/publish-all`, { token, method: 'POST', body: { confirm: l2.code } })
  ok(all.status === 200 && all.json?.published?.some((i) => String(i.id) === String(d)), 'Publish all publishes what was listed')
  ok((await live(d))?.title === 'Publish all draft, changed', 'the latest draft is live')
  ok(all.json?.heldBack?.some((i) => String(i.id) === String(c)) && (await latestDraft(c))?._status === 'draft', 'the [bracketed] draft is still held back')
}

// previewLink: only for a school in Setup or Review
ok(/isn't in Setup or Review/.test(await call(KEY, 'previewLink', { school: school.id })), 'previewLink refuses a school that isn\u2019t in setup')
await api(`/api/schools/${school.id}`, { token, method: 'PATCH', body: { setupStage: 'setup' } })
const plink = await call(KEY, 'previewLink', { school: school.id })
const purl = plink.match(/https?:\/\/\S+\/next\/setup-preview\?t=\S+/)?.[0]
ok(Boolean(purl), `previewLink gives a signed link (${plink.slice(0, 60)})`)
if (purl) {
  const res = await fetch(purl.replace(/^https?:\/\/[^/]+/, BASE), { redirect: 'manual' })
  ok(res.status === 307 || res.status === 302, 'the link opens the preview')
}
await api(`/api/schools/${school.id}`, { token, method: 'PATCH', body: { setupStage: null } })

// Only Banner 61 admins can make keys: an editor can't.
const editorEmail = `mcp-editor-${Date.now()}@example.com`
const editor = await api('/api/users', {
  token,
  method: 'POST',
  body: { email: editorEmail, password: 'mcp-editor-password-123', role: 'editor', tenants: [{ tenant: school.id, role: 'editor' }] },
})
ok(editor.status === 201, 'test editor created')
const editorToken = await login(editorEmail, 'mcp-editor-password-123')
const refused = await api('/api/payload-mcp-api-keys', {
  token: editorToken,
  method: 'POST',
  body: { label: 'nope', enableAPIKey: true, apiKey: `${KEY}-editor` },
})
ok(refused.status === 403, `an editor can't make a key (${refused.status})`)

// Put things back so later checks see the demo as it was.
if (fontId) await api(`/api/documents/${fontId}`, { token, method: 'DELETE' })
await api(`/api/payload-mcp-api-keys/${made.json?.doc?.id}`, { token, method: 'DELETE' })
ok((await mcp('tools/list', {}, { key: KEY })).status === 401, 'a deleted key stops working')

console.log(failed ? `\n${failed} MCP check(s) failed` : '\nAll MCP checks passed')
process.exit(failed ? 1 : 0)
