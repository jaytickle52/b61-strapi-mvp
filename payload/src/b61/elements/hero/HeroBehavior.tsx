'use client'
import { useEffect, useRef } from 'react'

/*
 * Ported from elements/Hero/behavior.js:
 * 1. Pause control for video / slideshow backgrounds (WCAG 2.2.2). The button
 *    ships hidden and is shown only when it can work: JS on, motion allowed.
 * 2. "Full" height fills the first screen: --b61-hero-offset is the hero's
 *    distance from the top of the page, if it starts within half a screen.
 * Each hero runs its own copy, so there is no global selector to collide.
 */
export default function HeroBehavior() {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = marker.current?.closest<HTMLElement>('[data-b61-hero]')
    if (!root) return
    const cleanups: (() => void)[] = []

    // 1. Pause
    const btn = root.querySelector<HTMLButtonElement>('.js-b61-hero-motion')
    const bg = root.querySelector<HTMLElement>('.b61-hero__bg')
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (btn && bg && !reduced) {
      const video = bg.querySelector('video')
      btn.hidden = false
      const onClick = () => {
        const paused = btn.getAttribute('aria-pressed') !== 'true'
        btn.setAttribute('aria-pressed', paused ? 'true' : 'false')
        btn.setAttribute('aria-label', paused ? 'Play background motion' : 'Pause background motion')
        bg.classList.toggle('is-paused', paused)
        if (video) {
          if (paused) video.pause()
          else video.play().catch(() => {})
        }
      }
      btn.addEventListener('click', onClick)
      cleanups.push(() => btn.removeEventListener('click', onClick))
    }

    // 3. Changing words: each takes the first word's place in turn, once,
    //    ending back on the first, inside five seconds (WCAG 2.2.2), so no
    //    pause button is needed. Nothing moves for visitors who ask for less motion.
    const rot = root.querySelector<HTMLElement>('[data-b61-rotate]')
    const word = rot?.querySelector<HTMLElement>('.b61-rotate__word')
    if (rot && word && !reduced) {
      let words: string[] = []
      try {
        words = JSON.parse(rot.dataset.b61Rotate || '[]')
      } catch {}
      if (words.length > 1) {
        const order = [...words.slice(1), words[0]]
        const gap = Math.max(1150, Math.floor(4800 / order.length))
        const timers: ReturnType<typeof setTimeout>[] = []
        order.forEach((w, i) => {
          timers.push(
            setTimeout(() => {
              word.classList.add('is-leaving')
              timers.push(
                setTimeout(() => {
                  word.textContent = w
                  word.classList.remove('is-leaving')
                }, 220),
              )
            }, 900 + gap * i),
          )
        })
        cleanups.push(() => timers.forEach(clearTimeout))
      }
    }

    // 4. Product stage: the screens take turns every 5 seconds until a visitor picks one
    //    (picking stops the turning and the float for good), pausing while the pointer or
    //    keyboard focus is on the stage and while the tab is hidden. The switcher is a tab
    //    list: arrow keys, Home and End move between views. Nothing moves under reduced motion.
    const stage = root.querySelector<HTMLElement>('[data-b61-stage]')
    if (stage) {
      const frames = Array.from(stage.querySelectorAll<HTMLElement>('.b61-stage__screen'))
      const tabs = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-b61-stage-tab]'))
      const panel = stage.querySelector<HTMLElement>('.b61-stage__panel')
      const list = stage.querySelector<HTMLElement>('[role="tablist"]')
      const n = frames.length
      let cur = 0
      let picked = false
      let held = false
      let paused = false
      const pauseBtn = stage.querySelector<HTMLButtonElement>('.b61-stage__pause')
      const show = (i: number) => {
        cur = (i + n) % n
        frames.forEach((el, k) => {
          const d = (k - cur + n) % n
          el.dataset.pos = String(d)
          if (d === 0) el.removeAttribute('aria-hidden')
          else el.setAttribute('aria-hidden', 'true')
        })
        tabs.forEach((t, k) => {
          t.setAttribute('aria-selected', k === cur ? 'true' : 'false')
          t.tabIndex = k === cur ? 0 : -1
        })
        if (panel && tabs[cur]) panel.setAttribute('aria-labelledby', tabs[cur].id)
      }
      const pick = (i: number, focus: boolean) => {
        picked = true
        stage.classList.add('is-picked')
        if (pauseBtn) pauseBtn.hidden = true
        show(i)
        if (focus) tabs[cur]?.focus()
      }
      if (list && n > 1) {
        list.hidden = false
        const onClick = (e: Event) => {
          const t = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-b61-stage-tab]')
          if (t) pick(Number(t.dataset.b61StageTab), false)
        }
        const onKey = (e: KeyboardEvent) => {
          const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? cur + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? cur - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
          if (next === null) return
          e.preventDefault()
          pick(next, true)
        }
        list.addEventListener('click', onClick)
        list.addEventListener('keydown', onKey)
        cleanups.push(() => {
          list.removeEventListener('click', onClick)
          list.removeEventListener('keydown', onKey)
        })
      }
      if (n > 1 && !reduced && stage.dataset.b61Stage !== 'still') {
        // The float runs only while the screens can turn, and stops with them.
        stage.classList.add('is-live')
        const sync = () => stage.classList.toggle('is-held', held || paused)
        const hold = () => {
          held = true
          sync()
        }
        const release = () => {
          held = stage.matches(':hover') || stage.contains(document.activeElement)
          sync()
        }
        if (pauseBtn) {
          pauseBtn.hidden = false
          const onPause = () => {
            paused = !paused
            pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false')
            pauseBtn.setAttribute('aria-label', paused ? 'Play the screens' : 'Pause the screens')
            sync()
          }
          pauseBtn.addEventListener('click', onPause)
          cleanups.push(() => pauseBtn.removeEventListener('click', onPause))
        }
        stage.addEventListener('pointerenter', hold)
        stage.addEventListener('pointerleave', release)
        stage.addEventListener('focusin', hold)
        const onOut = () => setTimeout(release, 0)
        stage.addEventListener('focusout', onOut)
        const timer = setInterval(() => {
          if (!picked && !held && !paused && !document.hidden) show(cur + 1)
        }, 5000)
        cleanups.push(() => {
          clearInterval(timer)
          stage.removeEventListener('pointerenter', hold)
          stage.removeEventListener('pointerleave', release)
          stage.removeEventListener('focusin', hold)
          stage.removeEventListener('focusout', onOut)
        })
      }
    }

    // 2. Fit the first screen
    const fit = () => {
      const top = root.getBoundingClientRect().top + window.scrollY
      const off = top > 0 && top < window.innerHeight * 0.5 ? Math.round(top) : 0
      root.style.setProperty('--b61-hero-offset', `${off}px`)
    }
    fit()
    let t: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(t)
      t = setTimeout(fit, 100)
    }
    window.addEventListener('resize', onResize)
    document.fonts?.ready.then(fit)
    cleanups.push(() => window.removeEventListener('resize', onResize))

    return () => cleanups.forEach((c) => c())
  }, [])

  return <span ref={marker} hidden />
}
