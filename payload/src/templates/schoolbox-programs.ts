import { toBody } from '../b61/kit/body'

/*
 * Schoolbox program pages. The parts come from the Launch Site template we
 * built on WordPress (its "Division-Level Page" and "Academics" pages, Dec
 * 2026), laid out with Banner 61 elements:
 *   - one page per division: title and one-line promise, then the story with
 *     a list, beside a "Keep exploring" box and a photo; then outcomes, a
 *     sample day and the invitation to visit;
 *   - the programs overview: what parents want and how the school answers it,
 *     three outcomes, every program, the invitation.
 * Surfaces alternate, so no two sections in a row share a colour.
 */

export type ProgramCopy = {
  name: string
  grades: string
  photos: { hero: string; side: string; day: string }
  intro: string
  heading: string
  lead: string
  parts: { title: string; text: string }[]
  points: string[]
  close: string
  outcomes: { heading: string; items: { icon: string; title: string; body: string }[] }
  day: { heading: string; rows: string[] }
}

export type Photo = (name: string) => number | undefined

const text = (t: string) => ({ type: 'text', text: t, format: 0, style: '', mode: 'normal', detail: 0, version: 1 })
export const p = (t: string) => ({ type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0, textStyle: '', children: [text(t)] })
export const h3 = (t: string) => ({ type: 'heading', tag: 'h3', format: '', indent: 0, version: 1, direction: 'ltr', children: [text(t)] })
export const rich = (...children: any[]) => ({ root: { type: 'root', format: '', indent: 0, version: 1, direction: 'ltr', children } })
export const url = (u: string) => ({ type: 'url', url: u })
export const heading = (t: string) => [{ text: t, emphasize: false }]
export const VISIT = '/schedule-a-visit'

export const hero = (o: { eyebrow: string; title: string; intro: string; image?: number }) => ({
  blockType: 'b61Hero', eyebrow: o.eyebrow, headingLevel: 'auto', heading: heading(o.title), subheadline: o.intro,
  buttons: [], layoutMode: o.image ? 'cover' : 'band', bandSize: 'compact', height: 'short', verticalPosition: 'center',
  ...(o.image ? { backgroundType: 'image', image: o.image, overlay: 'wash', overlayStrength: 65 } : {}),
  textAlign: 'left', surface: 'primary', entrance: 'on',
})

export const outcomes = (title: string, items: ProgramCopy['outcomes']['items'], intro?: string) => ({
  blockType: 'b61CardGrid', headingLevel: 'auto', heading: heading(title), ...(intro ? { intro: rich(p(intro)) } : {}),
  source: 'manual', mediaType: 'icon', cards: items.map((i) => ({ icon: i.icon, title: i.title, body: rich(p(i.body)) })),
  arrangement: 'grid', columns: '3', textAlign: 'center', cardStyle: 'bordered', cardSurface: 'light', surface: 'soft', entrance: 'on',
})

export const invite = (title: string, body: string) => ({
  blockType: 'b61Cta', headingLevel: 'auto', heading: heading(title), body: toBody([{ type: 'body', body: rich(p(body)) }], { quotePhoto: false }),
  buttons: [{ label: 'Schedule a visit', link: url(VISIT), variant: 'primary' }, { label: 'Ask a question', link: url('/contact'), variant: 'secondary' }],
  textAlign: 'center', position: 'center', surface: 'soft', textPanel: 'none', eyebrowRule: 'both', entrance: 'on',
})

export function schoolboxProgram(c: ProgramCopy, photo: Photo): any[] {
  const side = photo(c.photos.side)
  const day = photo(c.photos.day)
  return [
    hero({ eyebrow: c.grades, title: c.name, intro: c.intro, image: photo(c.photos.hero) }),
    {
      blockType: 'b61Section', columns: 'rail-right', surface: 'none', entrance: 'on',
      content: [
        {
          blockType: 'b61Prose', headingLevel: 'auto', heading: heading(c.heading), headPosition: 'above', textAlign: 'left', position: 'left', padTop: 'none', padBottom: 'none', surface: 'none', entrance: 'on',
          body: toBody([
            { type: 'body', body: rich(p(c.lead), ...c.parts.flatMap((x) => [h3(x.title), p(x.text)])) },
            ...c.points.map((t) => ({ type: 'iconrow', text: t, icon: 'check' })),
            { type: 'body', body: rich(p(c.close)) },
          ]),
        },
      ],
      side: [
        {
          blockType: 'b61Rail', surface: 'soft', actionsPosition: 'top', linksLabel: 'Keep exploring',
          buttons: [{ label: 'Plan a visit', link: url(VISIT), variant: 'primary' }],
          links: [
            { label: 'Why families choose us', icon: 'arrow', link: url('/about') },
            { label: 'All programs', icon: 'arrow', link: url('/programs') },
            { label: 'Meet our team', icon: 'arrow', link: url('/staff') },
            { label: 'Contact us', icon: 'arrow', link: url('/contact') },
          ],
        },
        ...(side ? [{ blockType: 'b61FramedImage', image: side, imageShape: 'landscape', widthStep: 7 }] : []),
      ],
    },
    outcomes(c.outcomes.heading, c.outcomes.items),
    {
      blockType: 'b61Split', eyebrow: 'What it looks like', headingLevel: 'auto', heading: heading(c.day.heading),
      body: toBody(c.day.rows.map((t) => ({ type: 'iconrow', text: t.replace(/\s{2,}/, ' · '), icon: 'clock' }))),
      buttons: [{ label: 'See it for yourself', link: url(VISIT), variant: 'link' }],
      media: 'photo', ...(day ? { image: day } : {}), imageShape: 'fixed', imageSide: 'left', verticalPosition: 'center', stackOrder: 'text',
      columnHeight: 'fit', headingAlign: 'left', surface: 'none', textPanel: 'none', frameColor: 'secondary', entrance: 'on',
    },
    invite(`Picture your child in our ${c.name.replace(/ School$/, ' school').toLowerCase()} classrooms.`, 'Come on a regular school day. Meet the teachers, sit in on a class and leave knowing whether this is the right place for your family.'),
  ]
}

/** The programs overview at /programs. */
export function schoolboxPrograms(schoolName: string, photo: Photo): any[] {
  const img = photo('two-girls-writing')
  return [
    hero({ eyebrow: 'Programs', title: 'Kindergarten through graduation', intro: 'One school, one set of convictions, and a plan for every stage of your child’s growth.', image: photo('teacher-at-board') }),
    {
      blockType: 'b61Split', eyebrow: 'Our approach', headingLevel: 'auto', heading: [{ text: 'You want your child to be challenged.', emphasize: false }, { text: 'And known.', emphasize: true }],
      body: toBody([{ type: 'body', body: rich(
        p('Most parents have seen it go one way or the other: a school with high standards where children get lost, or a caring school that never asks much of them.'),
        p(`At ${schoolName}, the two go together. Classes are small enough for teachers to know how each student learns, and they use that to ask for each student’s best.`),
      ) }]),
      buttons: [{ label: 'Plan a visit', link: url(VISIT), variant: 'primary' }],
      media: 'photo', ...(img ? { image: img } : {}), imageShape: 'fixed', imageSide: 'right', verticalPosition: 'center', stackOrder: 'text',
      columnHeight: 'fit', headingAlign: 'left', surface: 'none', textPanel: 'none', frameColor: 'secondary', entrance: 'on',
    },
    outcomes('What we work toward in every grade', [
      { icon: 'book', title: 'Clear thinking', body: 'Students read closely, reason carefully and explain their work.' },
      { icon: 'chat', title: 'Confident communication', body: 'They write often and speak in front of others from the early grades.' },
      { icon: 'cross', title: 'A living faith', body: 'Every subject is taught as part of God’s world, by teachers who live what they teach.' },
    ], 'The lessons change as children grow. These three goals stay the same.'),
    {
      blockType: 'b61CardGrid', headingLevel: 'auto', heading: heading('Find your child’s program'), source: 'programs', limit: 12, mediaType: 'image',
      arrangement: 'grid', columns: '3', textAlign: 'left', cardStyle: 'bordered', cardSurface: 'light', surface: 'none', entrance: 'on',
    },
    invite('Not sure where your child fits?', 'Tell us about your child. We will help you find the right grade and show you the classrooms.'),
  ]
}
