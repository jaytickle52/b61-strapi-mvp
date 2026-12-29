/* Colors for the app, worked out from the school's own (School settings > Look). */
import type { SchoolConfig } from './types'

type RGB = [number, number, number]

const parse = (hex: string): RGB | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}
const toHex = (c: RGB) => '#' + c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')

/** `amount` (0 to 1) of `over` laid on `base`. */
export function mix(base: string, over: string, amount: number): string {
  const a = parse(base)
  const b = parse(over)
  if (!a || !b) return base
  return toHex(a.map((n, i) => n + (b[i] - n) * amount) as RGB)
}

const luminance = (hex: string) => {
  const c = parse(hex) ?? [0, 0, 0]
  const [r, g, b] = c.map((n) => {
    const s = n / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast, 1 to 21. 4.5 is the least for ordinary text. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** White or near-black, whichever reads better on `fill`. */
export const readableOn = (fill: string) => (contrast('#ffffff', fill) >= contrast('#111111', fill) ? '#ffffff' : '#111111')

export type Palette = {
  background: string
  text: string
  /** Quieter text: dates, roles, captions. */
  muted: string
  /** Cards and chips, a step off the background. */
  card: string
  line: string
  primary: string
  onPrimary: string
  /** Links and small labels: a school color, only if it can be read on the background. */
  link: string
  /** A thin mark of school color on the primary band. */
  mark: string
  dark: boolean
}

const valid = (hex: string, fallback: string) => (parse(hex) ? hex : fallback)

export function paletteFor(t: SchoolConfig['theme']): Palette {
  const dark = t.tone === 'dark'
  const background = valid(t.background, dark ? '#101218' : '#ffffff')
  const text = valid(t.text, dark ? '#f2efe9' : '#111111')
  const primary = valid(t.primary, '#1f3a5f')
  const card = dark ? mix(background, text, 0.08) : valid(t.paper, mix(background, text, 0.04))
  const link = [t.primary, t.accent, t.secondary].find((c) => parse(c) && contrast(c, background) >= 4.5 && contrast(c, card) >= 4.5) ?? text
  return {
    background,
    text,
    muted: mix(background, text, 0.7),
    card,
    line: mix(background, text, 0.14),
    primary,
    onPrimary: readableOn(primary),
    link,
    mark: valid(t.secondary, primary),
    dark,
  }
}

export const NOTICE = {
  urgent: { fill: '#b3261e', text: '#ffffff' },
} as const
