import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import PageHeader from '@/components/PageHeader'
import ParentCalendar from '@/components/ParentCalendar'
import { B61Icon } from '@/b61/kit/render/icons'
import { resolveLink } from '@/b61/lib/media'
import { titleCase } from '@/b61/lib/title-case'
import { activeTheme } from '@/lib/active-theme'
import { getParentPassword, getParentResources, shownParentPassword } from '@/lib/data'
import { PARENT_COOKIE, parentAccessKey, parentSignedIn } from '@/lib/parent-access'

export const metadata = { title: 'Parent resources', robots: { index: false } }

async function signIn(formData: FormData) {
  'use server'
  const password = await getParentPassword()
  if (password && formData.get('password') === password) {
    ;(await cookies()).set(PARENT_COOKIE, await parentAccessKey(), { httpOnly: true, sameSite: 'lax', secure: true, maxAge: 60 * 60 * 24 * 30, path: '/' })
    redirect('/parents')
  }
  redirect('/parents?error=1')
}

async function signOut() {
  'use server'
  ;(await cookies()).delete(PARENT_COOKIE)
  redirect('/parents')
}

/** "PDF, 240 KB" for a file; nothing for a link. */
function fileNote(link: any): string | null {
  const doc = link?.type === 'document' && typeof link.document === 'object' ? link.document : null
  if (!doc?.filename) return null
  const kind = String(doc.filename).split('.').pop()!.toUpperCase()
  const kb = (doc.filesize ?? 0) / 1024
  return [kind, kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : kb ? `${Math.max(1, Math.round(kb))} KB` : ''].filter(Boolean).join(', ')
}

export default async function ParentsPage({ searchParams }: PageProps<'/parents'>) {
  if (!(await parentSignedIn())) {
    const { error } = await searchParams
    const demoPassword = await shownParentPassword()
    return (
      <>
        <PageHeader eyebrow="Families" title="Parent resources" intro="Tuition, handbooks, menus and forms for current families. Enter the parent password from the school office." />
        <section className="b61-wrap b61-wrap--band">
          <form action={signIn} className="b61-feedcard max-w-md space-y-4">
            {demoPassword && (
              <p className="b61-demo-hint">
                This is a demo. To see what parents see, use the password <strong>{demoPassword}</strong>.
              </p>
            )}
            <label className="block text-sm font-semibold" htmlFor="password">Parent password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="b61-search__input w-full" />
            {error && <p role="alert" className="text-sm text-red-700">That password didn't work. Please try again.</p>}
            <button type="submit" className="b61-btn b61-btn--primary b61-btn--block">Open parent resources</button>
          </form>
        </section>
      </>
    )
  }

  const bold = (await activeTheme()) === 'bold'
  const t = (s: string) => (bold ? titleCase(s) : s)
  const groups = (await getParentResources())
    .map((g) => ({ heading: g.heading, links: (g.links ?? []).map((l) => ({ ...l, ...resolveLink(l.link as any), note: fileNote(l.link) })).filter((l) => l.href) }))
    .filter((g) => g.links.length)
  const hasCalendar = groups.some((g) => g.links.some((l) => l.href === '/parents/calendar'))

  return (
    <>
      <PageHeader eyebrow="Families" title="Parent resources" intro={groups.length ? 'The things you need during the school year, in one place.' : 'Events and updates for current families, in one place.'} />
      {groups.length ? (
        <div className="b61-wrap b61-wrap--band b61-res">
          {groups.map((g, i) => (
            <section key={i} aria-labelledby={`res-${i}`}>
              <h2 id={`res-${i}`} className="mb-5 text-2xl">{t(g.heading)}</h2>
              <ul className="b61-res__grid">
                {g.links.map((l, k) => (
                  <li key={k}>
                    <Link href={l.href!} prefetch={false} className="b61-feedcard b61-res__card" {...(l.newTab ? { target: '_blank', rel: 'noopener' } : {})}>
                      <span className="b61-res__icon"><B61Icon name={l.icon ?? 'document'} /></span>
                      <span className="b61-res__words">
                        <span className="b61-res__label">{t(l.label)}</span>
                        {l.description && <span className="b61-res__text">{l.description}</span>}
                        {l.note && <span className="b61-res__note">{l.note}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!hasCalendar && <p>Looking for dates? <Link href="/parents/calendar" className="underline">See the family calendar</Link>.</p>}
        </div>
      ) : (
        <ParentCalendar />
      )}
      <form action={signOut} className="b61-wrap pb-14">
        <button type="submit" className="text-sm underline">Sign out</button>
      </form>
    </>
  )
}
