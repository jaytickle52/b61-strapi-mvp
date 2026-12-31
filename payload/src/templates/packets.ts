import { toBody } from '../b61/kit/body'
import { heading, outcomes, p, rich, url, VISIT } from './schoolbox-programs'

/*
 * Packet templates (src/packets): pages that take the place of a designed PDF.
 * Each starts as finished writing, not blanks, so a school leader edits
 * instead of facing an empty page. Only what the school alone knows is left in
 * [square brackets], and prices are left empty (publishing asks for them).
 */

type Grade = { name: string; detail?: string; amount?: number }
export type TuitionPacketFacts = {
  school: string
  year: string
  head: { name: string; role: string; photo?: number }
  admissions: { name: string; role: string }
  cover?: number
  grades: Grade[]
  payments: number
  secondChild?: number
  thirdChild?: number
  fees: Grade[]
  aidShare: string
  aidDue: string
  aidDecision: string
  quote: { text: string; who: string }
}

const TUITION_BLANKS = (school: string): TuitionPacketFacts => ({
  school,
  year: '[2027–28]',
  head: { name: '[Name]', role: 'Head of School' },
  admissions: { name: '[Name]', role: 'Director of Admissions' },
  grades: [{ name: 'Kindergarten' }, { name: 'Grades 1–5' }, { name: 'Grades 6–8' }, { name: 'Grades 9–12' }],
  payments: 10,
  fees: [{ name: 'Application fee', detail: 'Once, for each new student' }, { name: 'Enrollment deposit', detail: '[Does it count toward tuition?]' }],
  aidShare: '[About a third]',
  aidDue: '[March 1]',
  aidDecision: '[April 15]',
  quote: { text: '[A sentence or two from a parent who wondered whether they could afford it.]', who: '[Parent of a 4th grader]' },
})

const split = (o: { eyebrow: string; title: string; text: string[]; points?: string[]; image?: number; side: 'left' | 'right'; surface?: string }) => ({
  blockType: 'b61Split', eyebrow: o.eyebrow, headingLevel: 'auto', heading: heading(o.title),
  body: toBody([{ type: 'body', body: rich(...o.text.map(p)) }, ...(o.points ?? []).map((t) => ({ type: 'iconrow', text: t, icon: 'check' }))]),
  buttons: [], media: 'photo', ...(o.image ? { image: o.image } : {}), imageShape: 'fixed', imageSide: o.side, verticalPosition: 'center', stackOrder: 'text',
  columnHeight: 'fit', headingAlign: 'left', surface: o.surface ?? 'none', textPanel: 'none', frameColor: 'secondary', entrance: 'on',
})

export function tuitionPacket(school: string, facts: Partial<TuitionPacketFacts> = {}): any[] {
  const f = { ...TUITION_BLANKS(school), ...facts }
  return [
    {
      blockType: 'b61Hero', eyebrow: `${f.year} school year`, headingLevel: 'auto', heading: heading('Tuition and financial aid'),
      subheadline: 'What it costs, what it covers and how we can help.', buttons: [],
      layoutMode: f.cover ? 'cover' : 'type', height: 'full', bandSize: 'standard', verticalPosition: 'bottom',
      ...(f.cover ? { backgroundType: 'image', image: f.cover, overlay: 'gradient', overlayStrength: 80 } : {}),
      textAlign: 'left', surface: 'primary', entrance: 'on',
    },
    split({
      eyebrow: 'Welcome', title: 'Cost should be a conversation', side: 'right', image: f.head.photo,
      text: [
        'If you are reading this, you are probably asking two questions. Is this the right school for our child? And can we make it work?',
        `This guide answers the second one as plainly as we can. You will find every price, what it includes and how financial aid works. ${f.aidShare} of our families receive some help, so please don’t rule us out before we have talked.`,
        `${f.head.name}, ${f.head.role}`,
      ],
    }),
    {
      blockType: 'b61Tuition', eyebrow: 'Tuition', headingLevel: 'auto', heading: heading('What it costs'),
      grades: f.grades, payments: f.payments, secondChild: f.secondChild, thirdChild: f.thirdChild, estimator: true, fees: f.fees, surface: 'soft', entrance: 'on',
    },
    outcomes('What tuition covers', [
      { icon: 'book', title: 'Books and supplies', body: 'Textbooks, workbooks and classroom materials. There is no separate book bill in August.' },
      { icon: 'people', title: 'Teaching and support', body: 'Small classes, plus reading and math help for students who need more time.' },
      { icon: 'star', title: 'The rest of the day', body: 'Art, music, PE, chapel and field trips during school hours.' },
    ]),
    {
      blockType: 'b61CardGrid', eyebrow: 'Financial aid', headingLevel: 'auto', heading: heading('How to apply for help'),
      intro: rich(p(`${f.aidShare} of our families receive financial aid. The process is private, and applying never affects an admission decision.`)),
      source: 'manual', mediaType: 'none',
      cards: [
        { eyebrow: 'Step 1', title: 'Apply for admission', body: rich(p('Aid decisions are made after a student is accepted, so start there.')) },
        { eyebrow: `Step 2: by ${f.aidDue}`, title: 'Send your information', body: rich(p('Complete the online aid application. You will need your latest tax return.')) },
        { eyebrow: `Step 3: by ${f.aidDecision}`, title: 'Hear from us', body: rich(p('We email every family with a decision before a deposit is due.')) },
      ],
      arrangement: 'grid', columns: '3', textAlign: 'left', cardStyle: 'bordered', cardSurface: 'light', surface: 'none', entrance: 'on',
    },
    { blockType: 'b61Testimonial', surface: 'dark', quote: f.quote.text, attribution: f.quote.who, entrance: 'on' },
    {
      blockType: 'b61Accordion', eyebrow: 'Questions', headingLevel: 'auto', heading: heading('What families ask us'), faq: false, showNumbers: false, surface: 'none', entrance: 'on',
      items: [
        ['Who sees our financial information?', 'Only the aid committee. Teachers and other families never do.'],
        ['Do we apply for aid every year?', 'Yes. Family situations change, so we look at each application fresh.'],
        ['Can we use a state scholarship program?', 'Many families do. Ask our admissions office which programs apply to you.'],
        ['What if our income changes during the year?', 'Call us right away. We would rather adjust a plan than lose a family.'],
      ].map(([title, body]) => ({ title, body: rich(p(body)) })),
    },
    {
      blockType: 'b61Cta', eyebrow: 'Next steps', headingLevel: 'auto', heading: heading('Let’s talk it through'),
      body: toBody([{ type: 'body', body: rich(p(`${f.admissions.name}, our ${f.admissions.role}, is glad to go over the numbers with you, in person or by phone. No question is too small.`)) }], { quotePhoto: false }),
      buttons: [{ label: 'Schedule a visit', link: url(VISIT), variant: 'primary' }, { label: 'Ask a question', link: url('/contact'), variant: 'secondary' }],
      textAlign: 'center', position: 'center', surface: 'soft', textPanel: 'none', eyebrowRule: 'both', entrance: 'on',
    },
  ]
}
