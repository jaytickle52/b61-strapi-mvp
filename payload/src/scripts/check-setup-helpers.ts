import sharp from 'sharp'
import { gradeOptions } from '../forms/standard'
import { svgToPng } from '../mcp/photos'

/* Checks the Schoolbox setup helpers that need no server: grade choices and SVG logos. */
const failures: string[] = []
const check = (ok: boolean, what: string) => {
  console.log(`${ok ? '  ok ' : 'FAIL '} ${what}`)
  if (!ok) failures.push(what)
}

for (const [said, want] of [
  ['K-6', 'Kindergarten>6th'],
  ['K–12', 'Kindergarten>12th'],
  ['PreK-8', 'Preschool>8th'],
  ['Pre-K through 5th grade', 'Preschool>5th'],
  ['Preschool to 8th', 'Preschool>8th'],
  ['Kindergarten through 6th', 'Kindergarten>6th'],
  ['Grades 6-12', '6th>12th'],
  ['K-6, adding 7th-8th in 2028', 'Kindergarten>6th'],
  // Not a range we can read: every grade.
  ['Elementary', 'Preschool>12th'],
  ['12-1', 'Preschool>12th'],
  ['Opening in 2027-28', 'Preschool>12th'],
  ['', 'Preschool>12th'],
]) {
  const got = gradeOptions(said).map((o) => o.label)
  check(`${got[0]}>${got.at(-1)}` === want, `grades "${said}" offers ${want.replace('>', ' to ')} (got ${got[0]} to ${got.at(-1)})`)
}

const svg = (inner: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="71" height="60" viewBox="0 0 71 60">${inner}</svg>`)
const png = await svgToPng(svg('<circle cx="35" cy="30" r="20" fill="#485953"/><script>alert(1)</script>'))
const meta = await sharp(png).metadata()
check(meta.format === 'png' && meta.width === 1600 && Boolean(meta.hasAlpha), `a 71px SVG logo becomes a 1600px see-through PNG (${meta.width}×${meta.height})`)
check(!png.includes('alert(1)'), 'nothing of the SVG’s code is kept')
// A picture the SVG points at (a file on the server) must not be drawn.
const leak = await svgToPng(svg(`<image width="71" height="60" xlink:href="file://${process.cwd()}/demo-photos/backpack-friends.jpg"/>`))
check((await sharp(leak).stats()).channels[3].max === 0, 'an SVG can’t pull in files from the server')
let refused = false
await svgToPng(Buffer.from('not an svg')).catch(() => (refused = true))
check(refused, 'a broken SVG is refused')

console.log(failures.length ? `\n${failures.length} failed` : '\nAll setup helper checks passed')
process.exit(failures.length ? 1 : 0)
