import type { CSSProperties, ReactNode } from 'react'

/*
 * A screenshot in a browser-window frame (design fidelity, Dec 2026): a light bar with
 * three dots, an optional window title and an optional tag, then the picture. Used by the
 * Hero's Product stage and by Split's "Screen" photo shape. Styles: styles/screen.css.
 *
 * The frame is a picture of software, so it stays light on every band; its own words use
 * the ink colour on that light bar, never the band's text colour.
 */
export function ScreenFrame({
  title,
  tag,
  children,
  className,
  style,
  hidden,
  pos,
}: {
  title?: string | null
  tag?: string | null
  children: ReactNode
  className?: string
  style?: CSSProperties
  hidden?: boolean
  /** Product stage only: the screen's place in the fan (0 = in front). */
  pos?: number
}) {
  return (
    <div className={['b61-screen', className].filter(Boolean).join(' ')} style={style} {...(pos !== undefined ? { 'data-pos': pos } : {})} {...(hidden ? { 'aria-hidden': true } : {})}>
      <div className="b61-screen__bar" aria-hidden="true">
        <span className="b61-screen__dots">
          <span />
          <span />
          <span />
        </span>
        {title ? <span className="b61-screen__title">{title}</span> : null}
        {tag ? <span className="b61-screen__tag">{tag}</span> : null}
      </div>
      <div className="b61-screen__media">{children}</div>
    </div>
  )
}
