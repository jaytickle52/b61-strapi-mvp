/*
 * The tuition arithmetic, shared by the table and the estimator. The highest
 * tuition is paid in full and the savings come off the others, which is the
 * careful way round: a family is never quoted less than it would pay.
 */
export type Savings = { secondChild?: number | null; thirdChild?: number | null }

export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

/** One monthly payment, rounded up to a whole dollar so the payments always cover the year. */
export const monthly = (year: number, payments: number) => Math.ceil(year / payments)

export function estimate(tuitions: number[], s: Savings) {
  const sorted = [...tuitions].sort((a, b) => b - a)
  const full = sorted.reduce((t, n) => t + n, 0)
  const saved = sorted.reduce((t, n, i) => {
    const off = i === 0 ? 0 : i === 1 ? (s.secondChild ?? 0) : (s.thirdChild ?? 0)
    return t + Math.round((n * off) / 100)
  }, 0)
  return { full, saved, total: full - saved }
}
