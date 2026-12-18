import type { CSSProperties } from 'react'
import type { Page } from '@/payload-types'
import { imgProps } from '../../lib/media'
import { anchorAttr } from '../../kit/render/anchor'

export type DividerBlock = Extract<NonNullable<Page['sections']>[number], { blockType: 'b61Divider' }>

/* Ported from elements/Divider/html.twig (plugin 1.77.1). Decorative, so hidden from screen readers. */
export default function B61Divider({ block }: { block: DividerBlock; index?: number }) {
  const reveal = block.entrance !== 'off'
  const w = 'narrow'
  const wStep = block.widthStep ? Math.min(Math.max(Math.round(block.widthStep), 1), 7) : null
  const style = wStep ? ({ '--b61-div-len': `var(--b61-rule-len-${wStep})` } as CSSProperties) : undefined
  if (block.lineStyle === 'swoop') {
    const b = block
    const shape = b.swoopShape === 'rolling' ? 'rolling' : 'gentle'
    return (
      <div
        {...anchorAttr(block)}
        className={`b61-swoop b61-swoop--${b.swoopHeight ?? 'medium'} b61-swoop--from-${b.swoopFrom ?? 'page'} b61-swoop--into-${b.swoopInto ?? 'white'}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" focusable="false">
          <path fill="currentColor" d={SWOOPS[shape]} />
        </svg>
      </div>
    )
  }
  const orn = block.lineStyle === 'ornament' ? imgProps(block.ornament, '120px') : null
  return (
    <div {...anchorAttr(block)} className={`b61-rule${wStep ? ' b61-rule--wstep' : ''}`} style={style}>
      <div className={`b61-rule__inner b61-rule__inner--a${block.alignment ?? 'center'}${reveal ? ' b61-rule__inner--reveal' : ''}`} aria-hidden="true">
        {orn ? (
          <span className={`b61-rule__ornament b61-rule__ornament--w${w}`}>
            <img {...orn} alt="" loading="lazy" decoding="async" />
          </span>
        ) : (
          <span className={`b61-rule__line b61-rule__line--w${w} b61-rule__line--${block.weight ?? 'regular'} b61-rule__line--${block.lineColor ?? 'accent'}`} />
        )}
      </div>
    </div>
  )
}

// Two swoop paths from Banner 61's Spotlight design (Dec 2026); never flipped.
const SWOOPS = {
  gentle:
    'M0,0L48,32C96,64,192,128,288,165.3C384,203,480,213,576,208C672,203,768,181,864,176C960,171,1056,181,1152,160C1248,139,1344,85,1392,58.7L1440,32L1440,320L0,320Z',
  rolling:
    'M0,32L40,64C80,96,160,160,240,181.3C320,203,400,181,480,197.3C560,213,640,267,720,261.3C800,256,880,192,960,154.7C1040,117,1120,107,1200,85.3C1280,64,1360,32,1400,16L1440,0L1440,320L0,320Z',
}
