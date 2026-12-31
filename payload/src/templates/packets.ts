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

/* ---- Info packet ---- */

type Moment = { marker: string; title: string; text: string; image?: number }
export type InfoPacketFacts = {
  cover?: number
  head: { name: string; role: string; photo?: number }
  letter: string[]
  beliefs: { title: string; text: string }[]
  day: { title: string; intro: string; moments: Moment[] }
  teachers: { name: string; role: string; text: string; photo?: number }[]
  years: { intro: string; moments: Moment[] }
  numbers: { figure: string; label: string }[]
  more: { image: number; caption: string }[]
  quote: { text: string; who: string }
  fit: { yes: string[]; no: string[] }
  visit: string
}

const INFO_BLANKS: InfoPacketFacts = {
  head: { name: '[Name]', role: 'Head of School' },
  letter: [
    'You know your child better than any school ever will. You know what makes them laugh, what keeps them up at night and what they could become with the right people around them.',
    'Our work is to be some of those people. This is a short look at what that means here: what we believe, what an ordinary day is like and who your child would spend it with.',
  ],
  beliefs: [
    { title: 'So we teach the whole child', text: 'Scripture shapes every subject, and character counts as much as grades.' },
    { title: 'So we learn every name', text: 'Teachers know how each student learns, what they love and when something is wrong.' },
    { title: 'So we expect a lot', text: 'Strong reading, clear thinking and honest work, with help close by.' },
  ],
  day: {
    title: 'A Wednesday in [2nd grade]',
    intro: 'Not a special day. Just a normal one.',
    moments: [
      { marker: '[7:45]', title: 'At the front door', text: '[Who greets the children, and how?]' },
      { marker: '[8:15]', title: 'Chapel', text: '[Who leads it? Can parents come?]' },
      { marker: '[9:00]', title: 'Reading and writing', text: '[One thing this class does that children talk about at home.]' },
      { marker: '[10:15]', title: 'Recess', text: '[What does it look like on a normal day?]' },
      { marker: '[2:15]', title: '[Art, music or PE]', text: '[Something they are making or practicing now.]' },
      { marker: '[3:00]', title: 'Home again', text: '[How will you hear about the day?]' },
    ],
  },
  teachers: [
    { name: '[Name]', role: '[Elementary Principal]', text: '[One true thing a parent would remember about them.]' },
    { name: '[Name]', role: '[2nd Grade Teacher]', text: '[What does their class do every year?]' },
    { name: '[Name]', role: '[Middle School Principal]', text: '[Why do they love this age?]' },
    { name: '[Name]', role: '[High School Math]', text: '[What did they do before teaching?]' },
  ],
  years: {
    intro: 'The years go quickly. Here is some of what they hold.',
    moments: [
      { marker: 'Age 5', title: 'A hand to hold', text: '[How do you welcome a new kindergartner?]' },
      { marker: 'Age 8', title: 'A reader', text: '[What can your students do by the end of third grade?]' },
      { marker: 'Age 12', title: 'Good questions', text: '[Who does a middle schooler talk to when it gets hard?]' },
      { marker: 'Age 15', title: 'Work that matters', text: '[What do students build, lead or study in high school?]' },
      { marker: 'Age 18', title: 'Ready to go', text: '[How do you send seniors off?]' },
    ],
  },
  numbers: [
    { figure: '[16]', label: 'students in a typical class' },
    { figure: '[96%]', label: 'of graduates go on to college' },
    { figure: '[1 in 3]', label: 'families receive financial aid' },
  ],
  more: [],
  quote: { text: '[Two sentences from a parent about how their child has changed.]', who: '[Parent of a 4th grader]' },
  fit: {
    yes: ['You want faith to be part of the whole school day', 'You want teachers who know your child, and who know you', 'You want to be involved, and to hear from us before small things grow'],
    no: ['You would rather keep faith and school separate', '[A program or service you don’t offer]', '[Something families are sometimes surprised by]'],
  },
  visit: 'Come on a normal school day. You will sit in on a class, meet the teachers and ask us anything. Bring your child along.',
}

const bullets = (items: string[]) => ({
  type: 'list', listType: 'bullet', tag: 'ul', start: 1, format: '', indent: 0, version: 1, direction: 'ltr',
  children: items.map((t, i) => ({ type: 'listitem', value: i + 1, format: '', indent: 0, version: 1, direction: 'ltr', children: p(t).children })),
})
const moments = (list: Moment[]) => list.map(({ image, ...m }) => ({ ...m, ...(image ? { image } : {}) }))

/**
 * The info packet: who the school is, told through one child. It moves from
 * what we believe, to one ordinary day, to the people, to the years from
 * kindergarten to graduation, then says plainly who the school suits.
 */
export function infoPacket(school: string, facts: Partial<InfoPacketFacts> = {}): any[] {
  const f = { ...INFO_BLANKS, ...facts }
  const faces = f.teachers.some((t) => t.photo)
  return [
    {
      blockType: 'b61Hero', eyebrow: `Welcome to ${school}`, headingLevel: 'auto', heading: heading('Every child known, every day'),
      subheadline: 'A look at the years your child could spend here, from the first morning to graduation.', buttons: [],
      layoutMode: f.cover ? 'cover' : 'type', height: 'full', bandSize: 'standard', verticalPosition: 'bottom',
      ...(f.cover ? { backgroundType: 'image', image: f.cover, overlay: 'gradient', overlayStrength: 80 } : {}),
      textAlign: 'left', surface: 'primary', entrance: 'on',
    },
    split({ eyebrow: 'Welcome', title: 'You know your child best', side: 'right', image: f.head.photo, text: [...f.letter, `${f.head.name}, ${f.head.role}`] }),
    {
      blockType: 'b61CardGrid', eyebrow: 'What we believe', headingLevel: 'auto', heading: heading('God made your child on purpose'), intro: rich(p('Everything here starts with that.')),
      source: 'manual', mediaType: 'none', cards: f.beliefs.map((b) => ({ title: b.title, body: rich(p(b.text)) })),
      arrangement: 'grid', columns: '3', textAlign: 'left', cardStyle: 'plain', surface: 'dark', entrance: 'on',
    },
    { blockType: 'b61Timeline', eyebrow: 'A day here', headingLevel: 'auto', heading: heading(f.day.title), intro: rich(p(f.day.intro)), moments: moments(f.day.moments), look: 'list', surface: 'none', entrance: 'on' },
    {
      blockType: 'b61CardGrid', eyebrow: 'Our teachers', headingLevel: 'auto', heading: heading('The people who will know your child'),
      source: 'manual', mediaType: faces ? 'image' : 'none', cards: f.teachers.map((t) => ({ eyebrow: t.role, title: t.name, body: rich(p(t.text)), ...(t.photo ? { image: t.photo } : {}) })),
      arrangement: 'grid', columns: '4', textAlign: 'left', cardStyle: faces ? 'plain' : 'bordered', cardSurface: 'light', ...(faces ? { imageShape: 'custom', ratioW: 4, ratioH: 5 } : {}), surface: 'soft', entrance: 'on',
    },
    { blockType: 'b61Timeline', eyebrow: 'Growing up here', headingLevel: 'auto', heading: heading('From the first day to the last'), intro: rich(p(f.years.intro)), moments: moments(f.years.moments), look: 'photos', surface: 'none', entrance: 'on' },
    { blockType: 'b61StatsBand', headingLevel: 'auto', heading: [], stats: f.numbers, columns: '3', labelPosition: 'below', textAlign: 'center', itemStyle: 'plain', figureScale: 'large', surface: 'dark', entrance: 'on' },
    ...(f.more.length
      ? [{ blockType: 'b61Gallery', headingLevel: 'auto', heading: heading('After the bell'), media: 'gallery', images: f.more, scrollHint: 'Scroll', galleryLayout: 'strip', itemSize: 'medium', surface: 'none', entrance: 'on' }]
      : []),
    { blockType: 'b61Testimonial', surface: 'soft', quote: f.quote.text, attribution: f.quote.who, entrance: 'on' },
    {
      blockType: 'b61CardGrid', eyebrow: 'A good fit', headingLevel: 'auto', heading: heading('Is this the right school for you?'), intro: rich(p('No school is right for everyone. We would rather say so now.')),
      source: 'manual', mediaType: 'none',
      cards: [
        { title: 'We may be right for you if', body: rich(bullets(f.fit.yes)) },
        { title: 'We may not be if', body: rich(bullets(f.fit.no)) },
      ],
      arrangement: 'grid', columns: '2', textAlign: 'left', cardStyle: 'bordered', cardSurface: 'light', surface: 'none', entrance: 'on',
    },
    {
      blockType: 'b61Cta', eyebrow: 'Next steps', headingLevel: 'auto', heading: heading('Spend a morning with us'),
      body: toBody([{ type: 'body', body: rich(p(f.visit)) }], { quotePhoto: false }),
      buttons: [{ label: 'Schedule a visit', link: url(VISIT), variant: 'primary' }, { label: 'Ask for the tuition guide', link: url('/inquire'), variant: 'secondary' }],
      textAlign: 'center', position: 'center', surface: 'soft', textPanel: 'none', eyebrowRule: 'both', entrance: 'on',
    },
  ]
}
