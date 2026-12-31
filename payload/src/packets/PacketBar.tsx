'use client'
import { useEffect, useRef, useState } from 'react'
import type { Chapter } from './chapters'

/*
 * The packet's one piece of navigation: which chapter this is, the list of
 * them, and the next step. Slides in once the cover has gone by.
 */
export default function PacketBar({ chapters, action }: { chapters: Chapter[]; action: { label: string; href: string; newTab: boolean } | null }) {
  const [shown, setShown] = useState(false)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  const [read, setRead] = useState(0)
  const bar = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const start = document.querySelector('.b61-packet__inside')?.getBoundingClientRect().top ?? 0
      setShown(start < 80)
      let now = -1
      chapters.forEach((c, i) => {
        const top = document.getElementById(c.id)?.getBoundingClientRect().top
        if (top != null && top < window.innerHeight * 0.4) now = i
      })
      setAt(now)
      const room = document.documentElement.scrollHeight - window.innerHeight
      setRead(room > 0 ? Math.min(1, window.scrollY / room) : 0)
    }
    const later = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', later, { passive: true })
    window.addEventListener('resize', later)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', later)
      window.removeEventListener('resize', later)
    }
  }, [chapters])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    const away = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', away)
    return () => {
      document.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', away)
    }
  }, [open])

  if (!chapters.length && !action) return null
  return (
    <div ref={bar} className={`b61-pbar${shown ? ' is-shown' : ''}`} inert={!shown}>
      <div className="b61-pbar__row">
        {chapters.length > 0 && (
          <button ref={toggle} type="button" className="b61-pbar__toggle" aria-expanded={open} aria-controls="b61-pbar-list" onClick={() => setOpen(!open)}>
            <span className="b61-pbar__name">{at < 0 ? 'What’s inside' : chapters[at].name}</span>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
          </button>
        )}
        {action && (
          <a className="b61-pbar__go" href={action.href} {...(action.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            {action.label}
          </a>
        )}
      </div>
      <nav id="b61-pbar-list" className="b61-pbar__list" aria-label="Chapters" hidden={!open}>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={i === at ? 'true' : undefined} onClick={() => setOpen(false)}>
                {c.name}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <span className="b61-pbar__read" aria-hidden="true" style={{ transform: `scaleX(${read})` }} />
    </div>
  )
}
