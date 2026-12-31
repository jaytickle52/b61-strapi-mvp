'use client'
import { Link, toast } from '@payloadcms/ui'
import { useState } from 'react'
import { saveCheck } from './check'
import type { ReviewPage } from './state'

/*
 * What a school sees first while its site is in Review: how far along they
 * are, the next page to open, and every page with a "looks good" tick.
 * `preview` is Banner 61 looking at it: the ticks don't work.
 */
export function ReviewScreen({ name, pages: start, by, site, preview }: { name: string; pages: ReviewPage[]; by: string | null; site: string | null; preview?: boolean }) {
  const [pages, setPages] = useState(start)
  const done = pages.filter((p) => p.checked).length
  const next = pages.find((p) => !p.checked)
  const all = pages.length > 0 && !next

  const tick = async (id: ReviewPage['id'], checked: boolean) => {
    const set = (v: boolean) => setPages((list) => list.map((p) => (p.id === id ? { ...p, checked: v } : p)))
    set(checked)
    try {
      await saveCheck(id, checked)
    } catch (e: any) {
      set(!checked)
      toast.error(e.message)
    }
  }

  return (
    <div className="b61-review">
      <header>
        <h1>Review your website{name ? `, ${name}` : ''}</h1>
        <p className="b61-review__lead">
          Open each page, read it, and change any words you&apos;d like. Families can&apos;t see any of this yet, so you can&apos;t break
          anything.
        </p>
      </header>

      {pages.length > 0 && (
        <section className={`b61-review__card${all ? ' is-done' : ''}`} aria-label="Where you are">
          <div className="b61-review__count">
            <strong aria-live="polite">
              {done} of {pages.length} pages checked
            </strong>
            {by && <span>Please finish by {by}</span>}
          </div>
          <div className="b61-review__bar" role="progressbar" aria-label="Pages checked" aria-valuemin={0} aria-valuemax={pages.length} aria-valuenow={done}>
            <div style={{ width: `${(done / pages.length) * 100}%` }} />
          </div>
          <div className="b61-review__next">
            {next ? (
              <>
                <div>
                  <span>Up next</span>
                  <strong>{next.title}</strong>
                </div>
                <Link href={`/admin/collections/pages/${next.id}`} className="b61-review__go" prefetch={false}>
                  Open this page
                </Link>
              </>
            ) : (
              <>
                <div>
                  <strong>That&apos;s every page. Nice work.</strong>
                  <span>
                    Last step: answer our questions and tell us you&apos;re ready to launch.
                    {!site && ' You’ll find both on Your site, at the link we sent you.'}
                  </span>
                </div>
                {site && (
                  <a href={site} className="b61-review__go" target="_blank" rel="noreferrer">
                    Go to Your site
                  </a>
                )}
              </>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="b61-review-pages">
        <div className="b61-review__head">
          <h2 id="b61-review-pages">Your pages</h2>
          {pages.length > 0 && <span>Tick a page when it looks right to you</span>}
        </div>
        {pages.length === 0 && <p className="b61-review__lead">Your pages aren&apos;t here yet. We&apos;ll let you know when they are.</p>}
        <ul className="b61-review__pages">
          {pages.map((p) => (
            <li key={p.id}>
              <label>
                <input type="checkbox" checked={p.checked} disabled={preview} onChange={(e) => void tick(p.id, e.target.checked)} />
                <span>
                  <strong>{p.title}</strong>
                  <span className={p.checked ? 'is-good' : undefined}>{p.checked ? 'Looks good' : 'Not checked yet'}</span>
                </span>
              </label>
              <Link href={`/admin/collections/pages/${p.id}`} aria-label={`Edit ${p.title}`} className="b61-review__edit" prefetch={false}>
                Edit
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="b61-review__help">
        Stuck, or see something you can&apos;t change here?{' '}
        {site ? (
          <a href={site} target="_blank" rel="noreferrer">
            Tell us on Your site
          </a>
        ) : (
          'Tell us on Your site, at the link we sent you,'
        )}{' '}
        and we&apos;ll fix it.
      </p>
    </div>
  )
}
