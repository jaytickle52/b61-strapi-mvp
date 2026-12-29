/*
 * One school color in, the four theme colors out (SchoolColor in the design
 * system; the same math as its bundle.js).
 */
import { color } from './tokens'

type RGB = [number, number, number]

const parse = (hex: string): RGB | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
}
const toHex = (c: RGB) => '#' + c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')
const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => v + (b[i] - v) * t) as RGB

const luminance = (c: RGB) => {
  const [r, g, b] = c.map((n) => {
    const s = n / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast, 1 to 21. 4.5 is the least for ordinary text. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [a, b].map((x) => luminance(parse(x) ?? [0, 0, 0])).sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export type SchoolColors = {
  /** Main button, links, the current tab, the chosen date and filter: "tap here". */
  school: string
  /** The main button while it is pressed. */
  schoolDeep: string
  onSchool: string
  /** A pressed row; a multi-day event on the month grid. */
  schoolTint: string
}

/** Darkens the color only as far as it needs to read as text on white, soft and its own tint. */
export function schoolColors(picked: string): SchoolColors {
  const start = parse(picked) ?? parse('#1f3a5f')!
  for (let t = 0; ; t += 0.01) {
    const school = toHex(mix(start, [0, 0, 0], t))
    const schoolTint = toHex(mix(parse(school)!, [255, 255, 255], 0.89))
    if (t >= 0.99 || [color.white, color.soft, schoolTint].every((on) => contrast(school, on) >= 4.6))
      return { school, schoolDeep: toHex(mix(parse(school)!, [0, 0, 0], 0.28)), onSchool: '#ffffff', schoolTint }
  }
}
