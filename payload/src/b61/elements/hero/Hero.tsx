import type { CSSProperties } from 'react'
import type { Page } from '@/payload-types'
import { asMedia, focusOf, imgProps, resolveLink } from '../../lib/media'
import { Buttons, HeadingLines, revealAttr } from '../../kit/render/parts'
import HeroBehavior from './HeroBehavior'
import { splitWords } from './words'
import { resolveHeadingLevel } from '../../kit/groups'
import { bunnyBackground } from '../../kit/video'
import { headingText } from '../../kit/heading'
import { anchorAttr } from '../../kit/render/anchor'
import { ScreenFrame } from '../../kit/render/ScreenFrame'

export type HeroBlock = Extract<NonNullable<Page['sections']>[number], { blockType: 'b61Hero' }>

/*
 * B61 Hero markup, ported from elements/Hero/html.twig (plugin 1.77.1).
 * Same class names, same structure, same accessibility decisions, so the
 * plugin's own stylesheet (hero.css, copied unchanged) styles it.
 */
export default function B61Hero({ block, index = 0 }: { block: HeroBlock; index?: number }) {
  // Five kinds. Split screen, Big headline and Product stage are Payload-only layouts (L2)
  // and render on the band structure: a coloured surface carrying the text.
  const lm = block.layoutMode as string | null | undefined
  const kind = lm === 'band' || lm === 'split' || lm === 'type' || lm === 'stage' ? lm : 'cover'
  const mode = kind === 'cover' ? 'cover' : 'band'
  const side = block.splitSide === 'left' ? 'left' : 'right'
  const bgtype = block.backgroundType ?? 'image'
  const overlay = block.overlay ?? 'gradient'
  const surface = block.surface ?? 'primary'
  // Overlay + surface resolve to ONE scheme, which carries its text colours.
  const scheme = mode === 'band' ? surface : overlay === 'gradient' ? 'gradient' : surface
  // Empty: the plugin's default. 0-100: the overlay's opacity (was floored at 80).
  const ovop = typeof block.overlayStrength === 'number' ? Math.min(Math.max(Math.round(block.overlayStrength), 0), 100) : null
  const valign = mode === 'band' ? 'center' : (block.verticalPosition ?? 'bottom')
  const talign = block.textAlign ?? 'left'
  const pt = block.padTop ?? 'normal'
  const pb = block.padBottom ?? 'normal'
  const rv = block.entrance === 'off' ? 'off' : 'on'
  const ri = revealAttr(block.entrance)
  const Heading = resolveHeadingLevel(block.headingLevel, index)

  const title = headingText(block.heading)
  // One subheadline style: the body font (Jay, 19 Nov 2026).
  const intro = block.subheadline ?? ''
  const buttons = (block.buttons ?? []).filter((b) => b?.label)

  const video = asMedia(block.video)
  const videoWebm = asMedia(block.videoWebm)
  const bunny = bgtype === 'video' ? bunnyBackground((block as any).bunnyVideo) : null
  const poster = asMedia(block.poster) ?? (bunny ? { url: bunny.poster } : null)
  const slides = (block.slides ?? []).map((s) => s?.image).filter((m) => asMedia(m)?.url)
  const collage = (block.collage ?? []).map((c) => c?.image).filter((m) => asMedia(m)?.url).slice(0, 3)
  const bgImage = imgProps(block.image)
  // Big headline's showcase picture: framed under the words (design fidelity, Nov 2026).
  const showcase = kind === 'type' ? imgProps((block as any).showcase, '(max-width: 1200px) 100vw, 1120px') : null

  // Product stage: up to three screenshots in window frames, fanned beside the words.
  const screens = kind === 'stage' ? (((block as any).screens ?? []) as any[]).filter((s) => asMedia(s?.image)?.url).slice(0, 3) : []
  const stageStill = Boolean((block as any).stageStill)

  const hasMotion = (bgtype === 'video' && (bunny || video?.url)) || (bgtype === 'slideshow' && slides.length > 0)
  const hasMedia =
    kind === 'type'
      ? false
      : kind === 'stage'
        ? screens.length > 0
        : kind === 'split'
        ? Boolean(bgImage)
        : mode === 'band'
      ? collage.length > 0
      : bgtype === 'video'
        ? Boolean(bunny || video?.url || poster?.url)
        : bgtype === 'slideshow'
          ? slides.length > 0
          : Boolean(bgImage)

  // Per-instance rules (css.twig in the plugin) become modifier classes.
  const iStep = block.subheadlineWidth ? Math.min(Math.max(Math.round(block.subheadlineWidth), 1), 7) : null
  const bStep = kind === 'band' && block.columnBalance ? Math.min(Math.max(Math.round(block.columnBalance), 1), 7) : null
  const rootClass = [
    'b61-hero',
    `b61-hero--${mode}`,
    !hasMedia && 'b61-hero--no-media',
    kind === 'split' && `b61-hero--split b61-hero--split-${side}`,
    kind === 'type' && `b61-hero--type b61-hero--type-${block.bandSize === 'compact' ? 'compact' : 'standard'}`,
    showcase && 'b61-hero--showcase',
    kind === 'stage' && `b61-hero--stage b61-hero--stage-${block.bandSize === 'compact' ? 'compact' : 'standard'}`,
    // Split's surface is painted on the root, behind both halves.
    kind === 'split' && `b61-hero__band--${surface}`,
    hasMedia && mode === 'band' && kind !== 'stage' && `b61-hero--band-${block.bandSize === 'compact' ? 'compact' : 'standard'}`,
    hasMedia && mode === 'cover' && `b61-hero--h-${block.height ?? 'tall'}`,
    `b61-hero--ta-${talign}`,
    block.eyebrowRule && block.eyebrowRule !== 'site' && `b61-hero--rule-${block.eyebrowRule}`,
    iStep && 'b61-hero--istep',
    bStep && 'b61-hero--bstep',
  ]
    .filter(Boolean)
    .join(' ')
  const rootStyle = {
    ...(iStep ? { '--b61-hero-istep': `var(--b61-subhead-step-${iStep})` } : {}),
    ...(bStep ? { '--b61-hero-bstep': `var(--b61-balance-${bStep})` } : {}),
  } as CSSProperties

  // The region is named by its heading, so it is a real landmark; without a
  // heading there is nothing to name it by, and it stays a div.
  const headingId = `b61-hero-${block.id ?? index}-title`
  const Root = Boolean(title) ? 'section' : 'div'
  const isFirst = index === 0
  // First on the page and dark enough for white header text: a header set to
  // "Over the hero" (School settings > Style) may sit on it (chrome.css).
  const overOk = isFirst && (kind === 'cover' ? scheme === 'gradient' || scheme === 'primary' : kind !== 'split' && surface === 'primary')

  const bgStyle: CSSProperties = {}
  const focus = bgtype === 'image' || kind === 'split' ? focusOf(block.image) : undefined
  if (focus) (bgStyle as any)['--b61-photo-focus'] = focus
  if (bgtype === 'video' && poster?.url) {
    bgStyle.backgroundImage = `url("${encodeURI(poster.url)}")`
    bgStyle.backgroundSize = 'cover'
    bgStyle.backgroundPosition = 'center'
  }

  const innerClass = [
    'b61-hero__inner',
    `b61-hero__inner--pt-${pt}`,
    `b61-hero__inner--pb-${pb}`,
    `b61-hero__inner--${mode}`,
    `b61-hero__inner--v${valign}`,
    `b61-hero__inner--t${talign}`,
    `b61-hero__inner--on-${scheme}`,
    mode === 'band' && kind !== 'split' && `b61-hero__band--${surface}`,
    mode === 'band' && block.bandSize === 'compact' && 'b61-hero__inner--band-compact',
  ]
    .filter(Boolean)
    .join(' ')

  const trail = ((block as any).breadcrumb ?? []).filter((c: any) => c?.label)
  const text = (
    <>
      {trail.length > 0 && (
        <nav className="b61-hero__crumbs" aria-label="Breadcrumb" {...ri}>
          <ol>
            {trail.map((c: any, i: number) => {
              const last = i === trail.length - 1
              const { href, newTab } = last ? { href: null, newTab: false } : resolveLink(c.link)
              return (
                <li key={c.id ?? i}>
                  {href ? (
                    <a href={href} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                      {c.label}
                    </a>
                  ) : (
                    <span {...(last ? { 'aria-current': 'page' as const } : {})}>{c.label}</span>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      )}
      {block.eyebrow && (
        <span className="b61-hero__eyebrow" {...ri}>
          <span className="b61-hero__eyebrow-rule" aria-hidden="true" />
          <span className="b61-hero__eyebrow-text">{block.eyebrow}</span>
        </span>
      )}

      <HeadingLines
        as={Heading}
        id={headingId}
        className="b61-hero__title"
        lineClass="b61-hero__title-line"
        heading={block.heading}
        ri={ri}
        rotate={splitWords((block as any).changingWords)}
      />

      {intro && (
        <div className="b61-hero__subhead" {...ri}>
          {intro}
        </div>
      )}

      <Buttons buttons={buttons as any} className="b61-hero__actions" ri={ri} />
    </>
  )

  return (
    <Root {...anchorAttr(block)} className={rootClass} style={rootStyle} data-b61-hero="" {...(overOk ? { 'data-b61-over-ok': '' } : {})} {...(Root === 'section' ? { 'aria-labelledby': headingId } : {})}>
      {mode !== 'band' && (
        <>
          <div className={`b61-hero__bg b61-hero__bg--${bgtype}`} aria-hidden="true" style={bgStyle}>
            {bgtype === 'video' && bunny ? (
              <video className="b61-hero__video" autoPlay muted loop playsInline preload="metadata" poster={poster?.url ?? undefined}>
                {bunny.sources.map((src) => (
                  <source key={src} src={src} type="video/mp4" />
                ))}
              </video>
            ) : bgtype === 'video' && video?.url ? (
              <video className="b61-hero__video" autoPlay muted loop playsInline preload="metadata" poster={poster?.url ?? undefined}>
                {videoWebm?.url && <source src={videoWebm.url} type="video/webm" />}
                <source src={video.url} type={video.mimeType ?? undefined} />
              </video>
            ) : bgtype === 'slideshow' && slides.length > 0 ? (
              slides.map((s, i) => {
                const p = imgProps(s)!
                return (
                  <img
                    key={i}
                    className="b61-hero__slide"
                    {...p}
                    alt=""
                    {...(i === 0 ? { fetchPriority: isFirst ? ('high' as const) : undefined } : { loading: 'lazy' as const })}
                    style={{ animationDuration: `${slides.length * 7}s`, animationDelay: `${i * 7}s` }}
                  />
                )
              })
            ) : bgtype === 'image' && bgImage ? (
              <img {...bgImage} alt="" {...(isFirst ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
            ) : null}
          </div>
          {hasMotion && (
            <button type="button" className="b61-hero__motion js-b61-hero-motion" aria-pressed="false" aria-label="Pause background motion" hidden>
              <span className="b61-hero__motion-icon" aria-hidden="true" />
            </button>
          )}
          <div
            className={`b61-hero__scrim b61-hero__scrim--${scheme} b61-hero__scrim--at-v${valign} b61-hero__scrim--at-h${talign}`}
            aria-hidden="true"
            style={ovop !== null ? { opacity: ovop / 100 } : undefined}
          />
        </>
      )}

      {kind === 'split' && bgImage && (
        <div className={`b61-hero__split-media b61-hero__split-media--${side}`} style={bgStyle}>
          <img {...imgProps(block.image, '(max-width: 767px) 100vw, 50vw')!} alt={asMedia(block.image)?.alt ?? ''} {...(isFirst ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
        </div>
      )}

      <div data-b61-reveal={rv} className={innerClass}>
        {kind === 'split' ? (
          <div className={`b61-hero__grid b61-hero__grid--split b61-hero__grid--split-${side}`}>
            <div className="b61-hero__text">{text}</div>
          </div>
        ) : kind === 'stage' ? (
          <div className={`b61-hero__grid b61-hero__grid--stage${screens.length === 0 ? ' b61-hero__grid--text-only' : ''}`}>
            <div className="b61-hero__text">{text}</div>
            {screens.length > 0 && <Stage screens={screens} still={stageStill} id={`b61-hero-${block.id ?? index}-stage`} isFirst={isFirst} ri={ri} />}
          </div>
        ) : mode === 'band' ? (
          <div className={`b61-hero__grid${collage.length === 0 ? ' b61-hero__grid--text-only' : ''}`}>
            <div className="b61-hero__text">{text}</div>
            {collage.length > 0 && (
              <div className={`b61-hero__collage b61-hero__collage--n${collage.length}`}>
                {collage.map((img, i) => {
                  const media = asMedia(img)!
                  const f = focusOf(img)
                  return (
                    <figure key={i} className="b61-hero__fig" style={f ? ({ '--b61-photo-focus': f } as CSSProperties) : undefined}>
                      <div className="b61-hero__fig-frame">
                        <div className="b61-hero__fig-media">
                          <img {...imgProps(img, '(max-width: 900px) 50vw, 420px')!} alt={media.alt ?? ''} {...(i > 0 ? { loading: 'lazy' as const } : {})} />
                        </div>
                      </div>
                    </figure>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          text
        )}
        {showcase && (
          <figure className="b61-hero__showcase" style={focusOf((block as any).showcase) ? ({ '--b61-photo-focus': focusOf((block as any).showcase) } as CSSProperties) : undefined}>
            <div className="b61-hero__showcase-frame">
              <img {...showcase} alt={asMedia((block as any).showcase)?.alt ?? ''} {...(isFirst ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
            </div>
          </figure>
        )}
      </div>
      <span className="b61-hero__edge" aria-hidden="true" />
      <HeroBehavior />
    </Root>
  )
}

/*
 * Product stage (design fidelity, Dec 2026). Server-rendered in its resting state: the
 * first screen in front, the others stepped back behind it. HeroBehavior turns them and
 * shows the switcher; without script the first screen simply stays in front.
 */
function Stage({ screens, still, id, isFirst, ri }: { screens: any[]; still: boolean; id: string; isFirst: boolean; ri: ReturnType<typeof revealAttr> }) {
  const multi = screens.length > 1
  const tabId = (i: number) => `${id}-tab-${i}`
  return (
    <div className={`b61-stage b61-stage--n${screens.length}`} data-b61-stage={still ? 'still' : 'turn'} {...ri}>
      <div className="b61-stage__panel" id={`${id}-panel`} {...(multi ? { role: 'tabpanel', 'aria-labelledby': tabId(0) } : {})}>
        <div className="b61-stage__floater">
          {screens.map((s, i) => {
            const media = asMedia(s.image)!
            return (
              <ScreenFrame key={s.id ?? i} className="b61-stage__screen" pos={i} title={s.title} tag={s.tag} hidden={i > 0}>
                <img
                  {...imgProps(s.image, '(max-width: 900px) 100vw, 680px')!}
                  alt={media.alt ?? ''}
                  {...(i === 0 && isFirst ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })}
                />
              </ScreenFrame>
            )
          })}
        </div>
      </div>
      {multi && (
        <div className="b61-stage__controls">
        {!still && (
          <button type="button" className="b61-stage__pause" aria-pressed="false" aria-label="Pause the screens" hidden>
            <span className="b61-stage__pause-icon" aria-hidden="true" />
          </button>
        )}
        <div className="b61-stage__switch" role="tablist" aria-label="Choose a view" hidden>
          {screens.map((s, i) => (
            <button
              key={s.id ?? i}
              type="button"
              role="tab"
              id={tabId(i)}
              className="b61-stage__tab"
              aria-selected={i === 0 ? 'true' : 'false'}
              aria-controls={`${id}-panel`}
              tabIndex={i === 0 ? 0 : -1}
              data-b61-stage-tab={i}
            >
              {s.label || `View ${i + 1}`}
            </button>
          ))}
        </div>
        </div>
      )}
    </div>
  )
}
