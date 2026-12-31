import type { Page } from '@/payload-types'
import { resolveHeadingLevel } from '../../kit/groups'
import { BandHead, Buttons, eruleClass, revealAttr } from '../../kit/render/parts'
import { hasHeading } from '../../kit/heading'
import { anchorAttr } from '../../kit/render/anchor'
import { asMedia, focusOf, imgProps } from '../../lib/media'

export type TimelineBlock = Extract<NonNullable<Page['sections']>[number], { blockType: 'b61Timeline' }>
const NEXT = { h1: 'h2', h2: 'h3', h3: 'h4', h4: 'h5' } as const

export default function B61Timeline({ block, index = 0 }: { block: TimelineBlock; index?: number }) {
  const ri = revealAttr(block.entrance)
  const surface = block.surface ?? 'none'
  const as = resolveHeadingLevel(block.headingLevel, index)
  const Title = NEXT[as]
  const id = `b61-tml-${block.id ?? index}`
  const titled = hasHeading(block.heading)
  const Wrap = titled ? 'section' : 'div'
  const look = block.look === 'photos' ? 'photos' : 'list'
  const moments = (block.moments ?? []).filter((m) => m?.title || m?.marker)
  return (
    <div {...anchorAttr(block)} className={['b61-tml', eruleClass(block.eyebrowRule)].filter(Boolean).join(' ')}>
      <Wrap
        className={[
          'b61-tml__region',
          `b61-surface--${surface}`,
          surface !== 'none' && `b61-band--${surface}`,
          `b61-tml__region--pt-${block.padTop ?? 'normal'}`,
          `b61-tml__region--pb-${block.padBottom ?? 'normal'}`,
        ]
          .filter(Boolean)
          .join(' ')}
        data-b61-reveal={block.entrance === 'off' ? 'off' : 'on'}
        {...(titled ? { 'aria-labelledby': `${id}-heading` } : {})}
      >
        <BandHead block={block as any} prefix="b61-tml" as={as} headingId={`${id}-heading`} ri={ri} />
        {moments.length > 0 && (
          <ol className={`b61-tml__list b61-tml__list--${look}`}>
            {moments.map((m, i) => {
              const img = imgProps(m.image, look === 'photos' ? '(min-width: 900px) 560px, 100vw' : '(min-width: 900px) 340px, 100vw')
              const photo = img && <img {...img} alt={asMedia(m.image)?.alt ?? ''} loading="lazy" style={{ objectPosition: focusOf(m.image) }} />
              const marker = <p className="b61-tml__marker">{m.marker}</p>
              return (
                <li key={m.id ?? i} className={`b61-tml__moment${img ? '' : ' b61-tml__moment--plain'}`} {...ri}>
                  {look === 'photos' ? (
                    <div className="b61-tml__photo">
                      {photo}
                      {marker}
                    </div>
                  ) : (
                    marker
                  )}
                  <div className="b61-tml__words">
                    <Title className="b61-tml__title">{m.title}</Title>
                    {m.text && <p className="b61-tml__text">{m.text}</p>}
                  </div>
                  {look === 'list' && photo && <div className="b61-tml__photo">{photo}</div>}
                </li>
              )
            })}
          </ol>
        )}
        <Buttons buttons={block.buttons as any} className="b61-tml__actions b61-btn-group" ri={ri} />
      </Wrap>
    </div>
  )
}
