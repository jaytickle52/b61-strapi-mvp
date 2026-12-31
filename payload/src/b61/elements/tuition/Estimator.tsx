'use client'
import { useId, useState } from 'react'
import { estimate, monthly, usd, type Savings } from './estimate'

/* "Estimate your family's tuition": pick a grade for each child, see the year and the month. */
const MOST = 8

export default function Estimator({ grades, payments, savings, titleAs: Title }: { grades: { name: string; amount: number }[]; payments: number | null; savings: Savings; titleAs: 'h2' | 'h3' | 'h4' | 'h5' }) {
  const id = useId()
  const [kids, setKids] = useState<number[]>([0])
  const { saved, total } = estimate(kids.map((k) => grades[k]?.amount ?? 0), savings)
  return (
    <div className="b61-tui__est" role="group" aria-labelledby={`${id}-t`}>
      <Title className="b61-tui__est-title" id={`${id}-t`}>
        Estimate your family’s tuition
      </Title>
      <div className="b61-tui__kids">
        {kids.map((k, i) => (
          <div className="b61-tui__kid" key={i}>
            <label htmlFor={`${id}-${i}`}>{kids.length > 1 ? `Child ${i + 1}` : 'Your child'}</label>
            <select id={`${id}-${i}`} value={k} onChange={(e) => setKids(kids.map((x, j) => (j === i ? Number(e.target.value) : x)))}>
              {grades.map((g, j) => (
                <option key={j} value={j}>
                  {g.name}
                </option>
              ))}
            </select>
            {kids.length > 1 && (
              <button type="button" className="b61-tui__drop" aria-label={`Remove child ${i + 1}`} onClick={() => setKids(kids.filter((_, j) => j !== i))}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            )}
          </div>
        ))}
      </div>
      {kids.length < MOST && (
        <button type="button" className="b61-tui__add" onClick={() => setKids([...kids, 0])}>
          + Add another child
        </button>
      )}
      <div className="b61-tui__sum" aria-live="polite">
        <p className="b61-tui__total">
          <strong>{usd(total)}</strong> for the year
        </p>
        {payments && payments > 1 && (
          <p className="b61-tui__month">
            or {payments} payments of <strong>{usd(monthly(total, payments))}</strong>
          </p>
        )}
        {saved > 0 && <p className="b61-tui__saved">Includes {usd(saved)} off for brothers and sisters</p>}
      </div>
      <p className="b61-tui__fine">An estimate of tuition only, before fees and any financial aid.</p>
    </div>
  )
}
