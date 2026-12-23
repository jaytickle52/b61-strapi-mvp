import { toBody } from './kit/body'
import { heading, p, rich, url } from '../templates/schoolbox-programs'

/*
 * /features on the Schoolbox demo (Jay, 23 Dec 2026): what a Launch Site
 * includes, written to the school leader looking at the demo, not to parents.
 * The pictures are screenshots of this demo and its editor (demo-files/launch-*).
 * Claims to keep true: nightly backups (payload-backup.yml), 25 saved versions a
 * page, accessibility checks against WCAG 2.2 AA (a goal, never a guarantee),
 * price and setup fee as in banner61.com/launch-site-terms.
 */
export const START_FORM = 'https://basecamp.banner61.com/start/schoolbox'
const TERMS = 'https://banner61.com/launch-site-terms/'

export const FEATURE_IMAGES = {
  heritage: ['launch-heritage.jpg', 'A school home page in the Heritage look: serif headings, thin rules and boxed cards'],
  warm: ['launch-warm.jpg', 'A school home page in the Warm look: rounded type, soft corners and a curved photo'],
  bold: ['launch-bold.jpg', 'A school home page in the Bold look: large headings, square edges and solid color'],
  editor: ['launch-editor.jpg', 'The website editor: a form on the left with the heading being edited, and the page updating on the right'],
  screens: ['launch-screens.jpg', 'The same school home page on a computer, a tablet and a phone'],
  snow: ['launch-snow-day.jpg', 'A school home page with a red bar across the top that says School closed today for snow'],
} as const
type Image = (name: keyof typeof FEATURE_IMAGES) => number

const split = (o: { eyebrow: string; title: string; text: string; points: string[]; image: number; side: 'left' | 'right'; surface: string; screen?: string }) => ({
  blockType: 'b61Split', eyebrow: o.eyebrow, headingLevel: 'auto', heading: heading(o.title),
  body: toBody([{ type: 'body', body: rich(p(o.text)) }, ...o.points.map((t) => ({ type: 'iconrow', text: t, icon: 'check' }))]),
  media: 'photo', image: o.image, ...(o.screen ? { imageShape: 'screen', screenTitle: o.screen } : { imageShape: 'landscape' }), imageSide: o.side, verticalPosition: 'center', stackOrder: 'text',
  columnHeight: 'fit', headingAlign: 'left', surface: o.surface, textPanel: 'none', frameColor: 'secondary', entrance: 'on',
})

type Card = { icon?: string; image?: number; eyebrow?: string; title: string; body: string; to?: string; more?: string }
const cards = (o: { title: string; intro: string; items: Card[]; surface: string; align?: string }) => ({
  blockType: 'b61CardGrid', headingLevel: 'auto', heading: heading(o.title), intro: rich(p(o.intro)), source: 'manual',
  mediaType: o.items[0].image ? 'image' : o.items[0].icon ? 'icon' : 'none',
  cards: o.items.map(({ body, to, more, ...c }) => ({ ...c, body: rich(p(body)), ...(to ? { link: url(to), linkText: more } : {}) })),
  arrangement: 'grid', columns: '3', textAlign: o.align ?? 'left', cardStyle: 'bordered', cardSurface: 'light', surface: o.surface, entrance: 'on',
})

const look = (theme: string) => `/next/theme/${theme}?school=schoolbox&to=/home-${theme}`

export const featuresPage = (image: Image) => ({
  title: 'Features',
  slug: 'features',
  description: 'What a Launch Site from Banner 61 includes: three designs, a simple editor, announcement bars, forms and hosting, ready in weeks.',
  sections: [
    {
      blockType: 'b61Hero', eyebrow: 'Launch Sites by Banner 61', headingLevel: 'auto', heading: heading('Everything your school needs to launch'),
      subheadline: 'A complete website, built for you and simple to run. Ready in weeks, not months. Sometimes days.',
      buttons: [{ label: 'Get started', link: url(START_FORM), variant: 'primary' }, { label: 'See the three looks', link: url('#looks'), variant: 'secondary' }],
      layoutMode: 'band', bandSize: 'compact', height: 'short', verticalPosition: 'center', textAlign: 'left', surface: 'primary', entrance: 'on',
    },
    {
      ...cards({ title: 'Pick a look that fits your school', intro: 'Each one comes with your logo, your colors and your photos. See this demo school in all three.', surface: 'none', items: [
        { image: image('heritage'), title: 'Heritage', body: 'Traditional and collegiate, with serif headings and framed photos.', to: look('heritage'), more: 'See Heritage' },
        { image: image('warm'), title: 'Warm', body: 'Friendly and open, with rounded type and soft color.', to: look('warm'), more: 'See Warm' },
        { image: image('bold'), title: 'Bold', body: 'Confident and modern, with large headings and solid color.', to: look('bold'), more: 'See Bold' },
      ] }),
      anchor: 'looks',
    },
    split({ eyebrow: 'A simple editor', title: 'Click it. Change it. Done.', image: image('editor'), side: 'right', surface: 'soft', screen: 'Your website editor',
      text: 'If you can fill in a form, you can run this website. Click a section on the page, type in the box beside it and watch the page change as you go.',
      points: ['Add a section by choosing it from a list', 'Drag sections into the order you want', 'Nothing goes live until you press Publish'] }),
    cards({ title: 'A design that’s practically unbreakable', intro: 'You choose the words and photos. The design takes care of itself, so you can hand the editor to a busy office manager and stop worrying.', surface: 'none', align: 'center', items: [
      { icon: 'check', title: 'It always matches', body: 'Fonts, colors and spacing are built in. Every section you add looks like it belongs.' },
      { icon: 'grid', title: 'Nothing to knock loose', body: 'There are no boxes to nudge or sizes to set, so a small edit can’t throw off the page.' },
      { icon: 'clock', title: 'You can always go back', body: 'Earlier versions of each page are saved. Changed your mind? Restore the one you liked.' },
    ] }),
    split({ eyebrow: 'Every screen', title: 'Make it once. It works on every phone.', image: image('screens'), side: 'left', surface: 'soft',
      text: 'Most parents will see your site on a phone first. You never have to think about that. Everything you add rearranges itself to look right on phones, tablets and computers.',
      points: ['No separate mobile version to maintain', 'No responsive settings to learn', 'Menus, photos and forms all adjust on their own'] }),
    split({ eyebrow: 'Announcements', title: 'Snow day? Tell everyone in a minute.', image: image('snow'), side: 'right', surface: 'none', screen: 'yourschool.org',
      text: 'Put a bar across the top of every page for a delay, a closing or severe weather. Type the message, choose the red Urgent style and publish.',
      points: ['Set a time for it to disappear on its own', 'Use your school colors for good news and deadlines', 'Switch to a pop-up for an open house or enrollment push'] }),
    cards({ title: 'Enter it once. It shows up where it belongs.', intro: 'The things schools update most each have their own simple form. Fill it in, and your website places it for you.', surface: 'soft', items: [
      { icon: 'calendar', title: 'Events and calendar', body: 'Bring in your Google, Outlook or Apple calendar, and families can subscribe to yours.' },
      { icon: 'document', title: 'News', body: 'Post a story once and it appears on your news page and anywhere else you feature it.' },
      { icon: 'people', title: 'Staff directory', body: 'Photos, roles and bios, with buttons to sort by department.' },
      { icon: 'school', title: 'Programs', body: 'A full page for each grade level or division, all linked together.' },
      { icon: 'email', title: 'Forms', body: 'Inquiry, visit, contact and application forms are ready on day one. Add your own any time.' },
      { icon: 'heart', title: 'Parent resources', body: 'One password-protected page for tuition links, the handbook and the lunch menu.' },
    ] }),
    {
      blockType: 'b61Prose', eyebrow: 'Accessibility', headingLevel: 'auto', heading: heading('Built with every family in mind'), surface: 'none', entrance: 'on',
      body: toBody([
        { type: 'body', body: rich(p('A grandparent with low vision and a parent who can’t use a mouse should both be able to enroll a child. We build and test our designs with the Web Content Accessibility Guidelines (WCAG 2.2, level AA) as the goal.')) },
        ...['Text colors adjust so words stay readable on your school colors', 'Menus, buttons and forms work from a keyboard', 'The editor asks for a description of each photo, for people who use screen readers'].map((t) => ({ type: 'iconrow', text: t, icon: 'check' })),
      ]),
    },
    cards({ title: 'How it works', intro: 'Weeks, not months. A school that has its content ready can move even faster.', surface: 'soft', items: [
      { eyebrow: 'Step 1', title: 'Tell us about your school', body: 'Answer our questions, or upload pages you’ve already written. Add your photos and pick a look.' },
      { eyebrow: 'Step 2', title: 'We build it', body: 'You get a complete website to look over, with your words, photos and colors in place.' },
      { eyebrow: 'Step 3', title: 'You make it yours, then launch', body: 'Change anything you like in the editor. When you’re happy, we connect your domain and publish.' },
    ] }),
    {
      blockType: 'b61Accordion', headingLevel: 'auto', heading: heading('Questions school leaders ask'), faq: true, showNumbers: false, surface: 'none', entrance: 'on',
      items: ([
        ['What does it cost?', 'Hosting is $35 a month, month to month. The Herzog Foundation covers the $1,000 setup fee for schools that have completed Module 4 of SchoolBox and been assigned a mentor.'],
        ['What does hosting include?', 'We keep your site online, secure and up to date, and back it up every night. You won’t have plugins or updates to manage.'],
        ['Will families find us on Google?', 'The groundwork is done for you: page titles, descriptions, a site map and fast-loading photos. You can edit how each page appears in search.'],
        ['Do we need someone technical?', 'No. Most changes are typing in a box and pressing Publish. You can give several people their own sign-in and choose who is allowed to publish.'],
        ['Who writes the content?', 'You can answer our questions and AI will draft your pages from what you say, or you can upload your own. Either way, you review every word before launch.'],
        ['Who owns the website?', 'Your school owns its domain and its content. If you ever leave, we give you a free copy of your content.'],
      ] as [string, string][]).map(([title, a]) => ({ title, body: rich(p(a)) })),
    },
    {
      blockType: 'b61Cta', headingLevel: 'auto', heading: heading('Ready to see your school here?'),
      body: toBody([{ type: 'body', body: rich(p('The first form takes about two minutes. You can save your place and come back any time.')) }], { quotePhoto: false }),
      buttons: [{ label: 'Get started', link: url(START_FORM), variant: 'primary' }, { label: 'Read the terms', link: url(TERMS), variant: 'secondary' }],
      textAlign: 'center', position: 'center', surface: 'dark', textPanel: 'none', eyebrowRule: 'both', entrance: 'on',
    },
  ],
})
