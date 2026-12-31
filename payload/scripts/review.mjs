// Review mode (src/review), in a real browser: what a school sees while its
// Schoolbox site is in Review, what it may change, and that Banner 61 and the
// school's own people after launch get the full editor.
//
//   BASE_URL=http://localhost:3000 SMOKE_EMAIL=... SMOKE_PASSWORD=... node scripts/review.mjs
//
// With PAYLOAD_BASE_CAMP_KEY set to the server's value it also checks the date
// and link Base Camp sends. SHOTS=<folder> saves screenshots.
// Uses the Schoolbox demo school and puts it back as it was (no stage) at the end.
import { chromium } from '@playwright/test'

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const RUN = Date.now().toString(36)
let passed = 0
const failures = []
const check = (ok, what) => {
  if (ok) passed++
  else failures.push(what)
  console.log(`${ok ? '  ok ' : 'FAIL '} ${what}`)
}

async function api(method, p, { token, body, headers } = {}) {
  const res = await fetch(BASE + '/api' + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `JWT ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}
const signIn = async (email, password) => (await api('POST', '/users/login', { body: { email, password } })).json?.token

const token = await signIn(process.env.SMOKE_EMAIL, process.env.SMOKE_PASSWORD)
if (!token) throw new Error("Can't sign in as the admin")
const school = (await api('GET', '/schools?where[slug][equals]=schoolbox&depth=0', { token })).json?.docs?.[0]
if (!school) throw new Error('The Schoolbox demo school is missing (seed first).')
const id = school.id
const pagesOf = async (where) => (await api('GET', `/pages?where[school][${where}]=${id}&depth=0&draft=true&limit=200&sort=id&select[title]=true&select[slug]=true`, { token })).json.docs
const pages = await pagesOf('equals')
const elsewhere = (await pagesOf('not_equals'))[0]
const home = pages.find((p) => p.slug === 'home') ?? pages[0]
const stage = (setupStage) => api('PATCH', `/schools/${id}`, { token, body: { setupStage } })
const review = async () => (await api('GET', `/schools/${id}?depth=0`, { token })).json?.review

const made = []
const person = async (role) => {
  const email = `review-${role}-${RUN}@example.com`
  const password = `Review-test-${RUN}`
  const res = await api('POST', '/users', { token, body: { email, password, name: 'Robin Review', role: 'editor', tenants: [{ tenant: id, role }] } })
  made.push(res.json?.doc?.id)
  return { email, password, token: await signIn(email, password) }
}

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
const open = async (who, viewport = { width: 1440, height: 1000 }) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: process.env.SHOTS ? 2 : 1 })
  await page.goto(`${BASE}/admin/login`)
  await page.fill('input[name="email"]', who.email)
  await page.fill('input[name="password"]', who.password)
  await page.click('button[type="submit"]')
  await page.waitForURL(/\/admin(?!\/login)/)
  return page
}
const shot = async (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
const tick = (who, page, checked = true) => api('POST', '/schools/review/check', { token: who, body: { page, checked } })

try {
  const lead = await person('schoolAdmin')
  const helper = await person('contributor')

  // Ticks left by an earlier run on this database would throw the counts off
  await stage('review')
  for (const p of pages) await tick(lead.token, p.id, false)
  await stage(null)

  // Not in Review: nothing to tick
  check((await tick(lead.token, home.id)).status === 403, 'pages can’t be ticked before Review')

  const key = (process.env.PAYLOAD_BASE_CAMP_KEY ?? '').trim()
  const site = 'https://basecamp.banner61.com/projects/portal/review-test'
  if (key.length >= 32) {
    await stage('setup')
    const share = (extra) => api('POST', '/base-camp/share-drafts', { headers: { 'x-base-camp-key': key }, body: { school: id, names: [school.name], email: lead.email, ...extra } })
    const before = await review()
    const odd = await share({ editBy: 'soon', portalUrl: 'https://example.com/projects/portal/x' })
    check(odd.status === 200 && (await review())?.by === before?.by && (await review())?.site === before?.site, 'an odd date or another website’s link is left out, and the share still works')
    await share({ editBy: Date.now() + 20 * 86_400_000, portalUrl: site })
    check((await review())?.site === site && Boolean((await review())?.by), 'Base Camp’s date and Your site link are kept')
  } else await stage('review')

  // Who may tick what
  check((await tick(undefined, home.id)).status === 401, 'ticking needs sign-in')
  check((await tick(token, home.id)).status === 403, 'Banner 61 can’t tick for the school')
  if (elsewhere) check((await tick(lead.token, elsewhere.id)).status === 403, 'another school’s page is refused')
  check((await tick(lead.token, 'x')).status === 400, 'a tick needs a page')
  const both = await Promise.all(pages.slice(0, 4).map((p, i) => tick(i % 2 ? lead.token : helper.token, p.id)))
  check(both.every((r) => r.status === 200) && Object.keys((await review()).checked).length === Math.min(4, pages.length), 'ticks made at the same moment all count')
  await Promise.all(pages.slice(0, 4).map((p) => tick(lead.token, p.id, false)))
  check(Object.keys((await review()).checked).length === 0 && (key.length < 32 || (await review()).site === site), 'unticking clears them and keeps the rest')
  await api('PATCH', `/schools/${id}`, { token: lead.token, body: { review: { site: 'https://example.com' } } })
  check((await review())?.site !== 'https://example.com', 'a school account can’t write its review details directly')
  const own = (await api('GET', `/schools/${id}?depth=0`, { token: lead.token })).json
  check(own && !('review' in own), '… or read them from the API')

  // Nothing goes live from the school's side
  const publish = await api('PATCH', `/pages/${home.id}?depth=0`, { token: lead.token, body: { _status: 'published' } })
  check(publish.status === 403, 'a school in Review can’t publish a page')
  const draft = await api('PATCH', `/pages/${home.id}?draft=true&depth=0`, { token: lead.token, body: { title: home.title, _status: 'draft' } })
  check(draft.status === 200, '… but saves drafts as usual')

  // The first screen
  const page = await open(lead)
  await page.waitForSelector('.b61-review')
  const text = () => page.locator('.b61-review').innerText()
  check((await text()).includes('Review your website, Robin'), 'signing in opens the review, by name')
  check((await text()).includes(`0 of ${pages.length} pages checked`) && (await page.locator('.b61-review__pages li').count()) === pages.length, 'it lists the school’s pages, all of them')
  const listed = await page.locator('.b61-review__pages li strong').allInnerTexts()
  check(listed[0] === home.title, 'Home comes first')
  const settings = (await api('GET', `/school-settings?where[school][equals]=${id}&depth=1&draft=true`, { token })).json.docs[0]
  const linkOf = (l) => (l?.type === 'url' ? pages.find((p) => l.url === `/${p.slug}`)?.title : pages.find((p) => p.id === (l?.page?.id ?? l?.page))?.title)
  const inMenu = [...new Set((settings.menu ?? []).flatMap((m) => (m.kind === 'dropdown' ? m.links : m.kind === 'mega' ? m.columns.flatMap((c) => c.links) : [m])).map((x) => linkOf(x.link)).filter((t) => t && t !== home.title))]
  check(inMenu.length > 1 && listed.slice(1, inMenu.length + 1).join('|') === inMenu.join('|'), `… then the order of the site's menu (${inMenu.join(', ')})`)
  if (key.length >= 32) check(/Please finish by [A-Z][a-z]+ \d+/.test(await text()), 'it says when to finish')
  const menu = await page.locator('nav.nav__wrap').innerText()
  check(/Your review\s+Photos\s+Staff/.test(menu) && !/School settings|Analytics|Users|Redirects/.test(menu), 'the menu is Your review, Photos and Staff')
  check(!(await page.locator('.browse-by-folder-button').isVisible().catch(() => false)), '… without the folder button')
  await shot(page, 'review-start')

  const box = page.locator('.b61-review__pages input').nth(1)
  await box.check()
  await page.getByText(`1 of ${pages.length} pages checked`).waitFor()
  await page.waitForTimeout(500)
  await page.reload()
  await page.waitForSelector('.b61-review')
  check(await box.isChecked(), 'a tick is still there after a reload')

  // Inside a page
  await page.getByRole('link', { name: 'Open this page' }).click()
  await page.waitForURL(new RegExp(`/pages/${home.id}`))
  await page.waitForSelector('.b61-review-bar')
  check(true, '“Open this page” opens the next one, with the review bar')
  await page.waitForSelector('iframe#live-preview-iframe', { timeout: 20000 })
  check(true, 'the page itself opens beside the form')
  await page.waitForTimeout(4000)
  check((await page.locator('#action-save').count()) === 0, 'there is no Publish button')
  await shot(page, 'review-page')
  const title = `Home ${RUN}`
  await page.fill('#field-title', title)
  await page.getByRole('button', { name: 'This page looks good' }).click()
  await page.waitForURL(/\/admin\/?$/)
  await page.getByText(`2 of ${pages.length} pages checked`).waitFor()
  check(true, '“This page looks good” ticks it and goes back to the review')
  const saved = (await api('GET', `/pages/${home.id}?draft=true&depth=0`, { token })).json
  check(saved.title === title, '… with the words typed just before it saved')
  await shot(page, 'review-ticked')

  // All done
  for (const p of pages) await tick(lead.token, p.id)
  await page.goto(`${BASE}/admin`)
  await page.getByText('That’s every page. Nice work.').or(page.getByText("That's every page. Nice work.")).waitFor()
  check(key.length < 32 || (await page.getByRole('link', { name: 'Go to Your site' }).getAttribute('href')) === site, 'at the end it sends them to Your site')
  await shot(page, 'review-done')
  const phone = await open(lead, { width: 390, height: 844 })
  await phone.waitForSelector('.b61-review')
  check(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'it fits a phone')
  await shot(phone, 'review-phone')

  // Banner 61
  const us = await open({ email: process.env.SMOKE_EMAIL, password: process.env.SMOKE_PASSWORD })
  await us.context().addCookies([{ name: 'payload-tenant', value: String(id), url: BASE }])
  await us.goto(`${BASE}/admin`)
  check((await us.locator('.b61-welcome').count()) === 1 && /School settings/.test(await us.locator('nav.nav__wrap').innerText()), 'Banner 61 keeps the full editor')
  await us.getByRole('link', { name: 'See what they see' }).click()
  await us.waitForSelector('.b61-review')
  check(await us.locator('.b61-review__pages input').first().isDisabled(), '… and can look at the school’s screen without ticking')
  await us.goto(`${BASE}/admin/collections/pages/${home.id}`)
  await us.waitForSelector('#field-title')
  check((await us.locator('.b61-review-bar').count()) === 0, '… with no review bar on pages')

  // Live
  await stage('live')
  await page.goto(`${BASE}/admin`)
  await page.waitForSelector('.b61-welcome')
  const full = await page.locator('nav.nav__wrap').innerText()
  check(/Analytics/.test(full) && /School settings/.test(full) && !/Your review/.test(full), 'once Live, the school gets the full editor')
  check((await tick(lead.token, home.id)).status === 403, '… and pages aren’t ticked any more')
  const canPublish = await api('PATCH', `/pages/${home.id}?depth=0`, { token: lead.token, body: { title: home.title, _status: 'published' } })
  check(canPublish.status === 200, '… and can publish')
} catch (e) {
  failures.push(e.message)
  console.error(e)
} finally {
  await browser.close()
  await stage(null)
  for (const u of made) if (u) await api('DELETE', `/users/${u}`, { token })
  console.log(`\n${passed} passed, ${failures.length} failed`)
  process.exit(failures.length ? 1 : 0)
}
