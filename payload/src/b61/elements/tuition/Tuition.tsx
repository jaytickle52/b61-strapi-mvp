import type { Page } from '@/payload-types'
import { resolveHeadingLevel } from '../../kit/groups'
import { BandHead, Buttons, eruleClass, revealAttr } from '../../kit/render/parts'
import { hasHeading } from '../../kit/heading'
import { anchorAttr } from '../../kit/render/anchor'
import Estimator from './Estimator'
import { monthly, usd } from './estimate'

export type TuitionBlock = Extract<NonNullable<Page['sections']>[number], { blockType: 'b61Tuition' }>
const NEXT = { h1: 'h2', h2: 'h3', h3: 'h4', h4: 'h5' } as const

export default function B61Tuition({ block, index = 0 }: { block: TuitionBlock; index?: number }) {
  const ri = revealAttr(block.entrance)
  const surface = block.surface ?? 'none'
  const as = resolveHeadingLevel(block.headingLevel, index)
  const Sub = NEXT[as]
  const id = `b61-tui-${block.id ?? index}`
  const titled = hasHeading(block.heading)
  const Wrap = titled ? 'section' : 'div'
  const grades = (block.grades ?? []).filter((g) => g?.name)
  const priced = grades.flatMap((g) => (typeof g.amount === 'number' ? [{ name: g.name, amount: g.amount }] : []))
  const payments = block.payments && block.payments > 1 ? block.payments : null
  const fees = (block.fees ?? []).filter((f) => f?.name)
  const second = block.secondChild ?? 0
  const third = block.thirdChild ?? 0
  return (
    <div {...anchorAttr(block)} className={['b61-tui', eruleClass(block.eyebrowRule)].filter(Boolean).join(' ')}>
      <Wrap
        className={[
          'b61-tui__region',
          `b61-surface--${surface}`,
          surface !== 'none' && `b61-band--${surface}`,
          `b61-tui__region--pt-${block.padTop ?? 'normal'}`,
          `b61-tui__region--pb-${block.padBottom ?? 'normal'}`,
        ]
          .filter(Boolean)
          .join(' ')}
        data-b61-reveal={block.entrance === 'off' ? 'off' : 'on'}
        {...(titled ? { 'aria-labelledby': `${id}-heading` } : {})}
      >
        <BandHead block={block as any} prefix="b61-tui" as={as} headingId={`${id}-heading`} ri={ri} />
        {grades.length > 0 && (
          <div className="b61-tui__cols" {...ri}>
            <div className="b61-tui__main">
              <table className="b61-tui__table">
                <thead>
                  <tr>
                    <th scope="col">Grade</th>
                    <th scope="col">Year</th>
                    {payments && (
                      <th scope="col">
                        Month <span className="b61-tui__times">(× {payments})</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {grades.map((g, i) => (
                    <tr key={g.id ?? i}>
                      <th scope="row">
                        {g.name}
                        {g.detail && <span className="b61-tui__detail">{g.detail}</span>}
                      </th>
                      <td>{typeof g.amount === 'number' ? usd(g.amount) : '[Amount]'}</td>
                      {payments && <td>{typeof g.amount === 'number' ? usd(monthly(g.amount, payments)) : '–'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {(second > 0 || third > 0) && (
                <p className="b61-tui__siblings">
                  <strong>Brothers and sisters:</strong>{' '}
                  {[second > 0 && `${second}% off the second child`, third > 0 && `${third}% off the third and each one after`].filter(Boolean).join(', ')}. The highest tuition is paid in full.
                </p>
              )}
              {fees.length > 0 && (
                <>
                  <Sub className="b61-tui__subhead">Other costs</Sub>
                  <dl className="b61-tui__fees">
                    {fees.map((f, i) => (
                      <div key={f.id ?? i}>
                        <dt>
                          {f.name}
                          {f.detail && <span className="b61-tui__detail">{f.detail}</span>}
                        </dt>
                        <dd>{f.amount === 0 ? 'Included' : typeof f.amount === 'number' ? usd(f.amount) : ''}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </div>
            {block.estimator !== false && priced.length > 0 && (
              <Estimator grades={priced} payments={payments} savings={{ secondChild: second, thirdChild: third }} titleAs={Sub} />
            )}
          </div>
        )}
        <Buttons buttons={block.buttons as any} className="b61-tui__actions b61-btn-group" ri={ri} />
      </Wrap>
    </div>
  )
}
