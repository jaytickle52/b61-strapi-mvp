import { toBody } from './kit/body'
import { h3, heading, hero, invite, outcomes, p, rich, url, VISIT, type Photo } from '../templates/schoolbox-programs'

/*
 * The rest of the Schoolbox demo's pages: Admissions, Student Life and the two
 * policy pages in the footer, with the menus that reach them. Sample words for
 * a made-up school; the policy pages say so on the page.
 */

type DemoPage = { title: string; slug: string; description: string; sections: (photo: Photo, school: string) => any[] }

const split = (o: { eyebrow: string; title: string; text: string[]; points?: string[]; icon?: string; image?: number; side?: 'left' | 'right'; button?: [string, string] }) => ({
  blockType: 'b61Split', eyebrow: o.eyebrow, headingLevel: 'auto', heading: heading(o.title),
  body: toBody([{ type: 'body', body: rich(...o.text.map(p)) }, ...(o.points ?? []).map((t) => ({ type: 'iconrow', text: t, icon: o.icon ?? 'check' }))]),
  buttons: o.button ? [{ label: o.button[0], link: url(o.button[1]), variant: 'link' }] : [],
  media: 'photo', ...(o.image ? { image: o.image } : {}), imageShape: 'fixed', imageSide: o.side ?? 'right', verticalPosition: 'center', stackOrder: 'text',
  columnHeight: 'fit', headingAlign: 'left', surface: 'none', textPanel: 'none', frameColor: 'secondary', entrance: 'on',
})

const cards = (o: { title: string; intro?: string; items: { eyebrow?: string; title: string; body: string; image?: number; to?: string; more?: string }[]; surface?: string; columns?: string }) => ({
  blockType: 'b61CardGrid', headingLevel: 'auto', heading: heading(o.title), ...(o.intro ? { intro: rich(p(o.intro)) } : {}), source: 'manual',
  mediaType: o.items.some((i) => i.image) ? 'image' : 'none',
  cards: o.items.map((i) => ({ ...(i.eyebrow ? { eyebrow: i.eyebrow } : {}), title: i.title, body: rich(p(i.body)), ...(i.image ? { image: i.image } : {}), ...(i.to ? { link: url(i.to), linkText: i.more ?? 'Learn more' } : {}) })),
  arrangement: 'grid', columns: o.columns ?? '3', textAlign: 'left', cardStyle: 'bordered', cardSurface: 'light', surface: o.surface ?? 'soft', entrance: 'on',
})

const questions = (title: string, items: [string, string][], surface = 'none') => ({
  blockType: 'b61Accordion', headingLevel: 'auto', heading: heading(title), items: items.map(([t, a]) => ({ title: t, body: rich(p(a)) })), faq: true, showNumbers: false, surface, entrance: 'on',
})

const policy = (note: string, parts: [string, string[]][]) => [
  {
    blockType: 'b61Prose', headingLevel: 'auto', heading: [] as any[], headPosition: 'above', textAlign: 'left', position: 'left', measureStep: 5, surface: 'none', entrance: 'off',
    body: toBody([{ type: 'body', body: rich(p(note), ...parts.flatMap(([t, ps]) => [h3(t), ...ps.map(p)])) }]),
  },
]
const SAMPLE = 'This is sample text for a demo website. Each school replaces it with its own policy before launch.'

export const SCHOOLBOX_PAGES: DemoPage[] = [
  {
    title: 'Admissions', slug: 'admissions', description: 'How to join our school: visit, apply and enroll, with answers to the questions families ask most.',
    sections: (photo) => [
      hero({ eyebrow: 'Admissions', title: 'Start with a visit', intro: 'We will walk with you from the first conversation to the first day of school.', image: photo('backpack-friends') }),
      cards({ title: 'How admissions works', surface: 'none', items: [
        { eyebrow: 'Step 1', title: 'Visit', body: 'Meet the teachers, sit in on a class and ask us anything. Most visits take about an hour.', to: VISIT, more: 'Schedule a visit' },
        { eyebrow: 'Step 2', title: 'Apply', body: 'Fill in the online application. It takes about ten minutes, and you can add a report card.', to: '/apply', more: 'Start an application' },
        { eyebrow: 'Step 3', title: 'Meet with us', body: 'Your child spends a morning in class, and you sit down with the principal for a family interview.' },
      ] }),
      outcomes('What we look for', [
        { icon: 'heart', title: 'Shared purpose', body: 'Families who want faith and learning to grow side by side.' },
        { icon: 'book', title: 'Ready to learn', body: 'Students willing to work hard, wherever they are starting from.' },
        { icon: 'people', title: 'A two-way fit', body: 'We want this to be right for your child, and we will be honest if it is not.' },
      ]),
      questions('Questions families ask', [
        ['When should we apply?', 'Applications for fall open in January. We accept students during the year when a grade has room.'],
        ['Do students need to be tested?', 'Students entering grades 1 to 12 complete a short reading and math assessment. It helps us place them well.'],
        ['Do families have to be members of a church?', 'No. We ask one parent to read our statement of faith and support what we teach.'],
        ['Do you offer financial aid?', 'Yes. About a third of our families receive some help. See Tuition and Aid to learn how to apply.'],
      ]),
      invite('Come see it for yourself', 'The best way to know whether this is the right school is to spend a morning here.'),
    ],
  },
  {
    title: 'Tuition and Aid', slug: 'tuition-and-aid', description: 'How to get our tuition guide, what tuition covers and how to apply for financial aid.',
    sections: (photo) => [
      hero({ eyebrow: 'Admissions', title: 'Tuition and aid', intro: 'We want cost to be a conversation, not a closed door.', image: photo('high-five') }),
      split({ eyebrow: 'Tuition', title: 'Ask for our tuition guide', image: photo('two-girls-writing'), button: ['Request the tuition guide', '/inquire'],
        text: ['Tuition depends on grade level and the number of children you enroll. Tell us a little about your family and we will email the full guide the same day.'],
        points: ['Books and classroom supplies are included', 'Discounts for brothers and sisters', 'Pay yearly, by semester or monthly'] }),
      cards({ title: 'How financial aid works', items: [
        { eyebrow: 'Step 1', title: 'Apply for admission', body: 'Aid decisions are made after a student is accepted, so start there.' },
        { eyebrow: 'Step 2', title: 'Send your information', body: 'Complete the aid application by March 1. A third party reviews it in confidence.' },
        { eyebrow: 'Step 3', title: 'Hear from us', body: 'We email every family with a decision by April 15, before a deposit is due.' },
      ] }),
      questions('Common questions', [
        ['Who sees our financial information?', 'Only the aid committee. Teachers and other families never do.'],
        ['Do we have to apply every year?', 'Yes. Family situations change, so we look at each application fresh.'],
        ['Can we use state scholarship programs?', 'Many families do. Ask our admissions office which programs apply to you.'],
      ]),
      invite('Talk it through with us', 'Every family’s situation is different. We are glad to answer questions before you apply.'),
    ],
  },
  {
    title: 'Pay Tuition', slug: 'pay-tuition', description: 'Where families pay tuition online.',
    sections: () => [
      hero({ eyebrow: 'Parent resources', title: 'Pay tuition', intro: 'On a real school’s website, this opens the payment system the school already uses.' }),
      { blockType: 'b61Prose', headingLevel: 'auto', body: rich(
        p('This is a demo, so there is nothing to pay here. The Pay tuition link on the Parent resources page can go straight to FACTS, Blackbaud or any other payment site, and it can be changed at any time in School settings.'),
        h3('Questions about your account'),
        p('Call the front office and ask for the business office. We can go over your balance, change your payment plan or talk about financial aid.'),
      ), surface: 'none', entrance: 'on' },
    ],
  },
  {
    title: 'Student Life', slug: 'student-life', description: 'Athletics, fine arts, discipleship and the friendships that make school a place students love.',
    sections: (photo) => [
      hero({ eyebrow: 'Student Life', title: 'More than a school day', intro: 'Teams, stages, service days and friends who feel like family.', image: photo('schoolyard-chat') }),
      cards({ title: 'Find your place', surface: 'none', items: [
        { title: 'Athletics', body: 'Teams for grades 6 to 12, and a place for beginners.', image: photo('girls-soccer-field'), to: '/athletics' },
        { title: 'Fine Arts', body: 'Choir, theater and art, open to every student.', image: photo('brush-painting'), to: '/fine-arts' },
        { title: 'Discipleship', body: 'Chapel, small groups and serving other people.', image: photo('open-bible'), to: '/discipleship' },
      ] }),
      outcomes('Clubs and traditions', [
        { icon: 'bolt', title: 'Robotics', body: 'Students design, build and compete from sixth grade on.' },
        { icon: 'chat', title: 'Speech and debate', body: 'Practice twice a week and tournaments each spring.' },
        { icon: 'star', title: 'House days', body: 'Every student belongs to a house that mixes all the grades.' },
      ]),
      split({ eyebrow: 'Together', title: 'Older students look out for younger ones', image: photo('high-five'), side: 'left', button: ['See upcoming events', '/events'],
        text: ['Each senior is paired with a kindergartner. They read together, eat lunch together and walk in side by side on the first day of school.', 'By spring, it is hard to say who enjoys it more.'] }),
      invite('Spend a day with us', 'Your child can shadow a student in the same grade and see what a normal day feels like.'),
    ],
  },
  {
    title: 'Athletics', slug: 'athletics', description: 'Our teams by season, what we ask of athletes and how to join.',
    sections: (photo) => [
      hero({ eyebrow: 'Student Life', title: 'Athletics', intro: 'We compete hard, treat people well and want every athlete to love the game.', image: photo('girls-soccer-field') }),
      cards({ title: 'Teams by season', surface: 'none', items: [
        { eyebrow: 'Fall', title: 'August to October', body: 'Volleyball, soccer and cross country.' },
        { eyebrow: 'Winter', title: 'November to February', body: 'Girls and boys basketball, and cheer.' },
        { eyebrow: 'Spring', title: 'March to May', body: 'Baseball, softball, track and golf.' },
      ] }),
      split({ eyebrow: 'Our approach', title: 'Character shows up at practice', image: photo('basketball-gym'), button: ['Ask about a team', '/contact'],
        text: ['Coaches here are teachers first. They expect effort, honesty and respect for officials and opponents, whatever the score.'],
        points: ['Middle school teams keep every student who tries out', 'Athletes keep passing grades to play', 'Every team takes on one service project a season'] }),
      invite('Come watch a game', 'Home games are free and open to everyone. It is a good way to meet our families.'),
    ],
  },
  {
    title: 'Fine Arts', slug: 'fine-arts', description: 'Art, choir and theater for every grade, with performances through the year.',
    sections: (photo) => [
      hero({ eyebrow: 'Student Life', title: 'Fine arts', intro: 'Students learn to make beautiful things and to share them without fear.', image: photo('cactus-mural') }),
      cards({ title: 'What students can join', surface: 'none', items: [
        { title: 'Visual art', body: 'Weekly classes through fifth grade, then drawing, painting and ceramics as electives.' },
        { title: 'Choir', body: 'An Elementary choir, a middle school ensemble and an audition choir in high school.' },
        { title: 'Theater', body: 'A fall play and a spring musical. Every student who wants a part gets one.' },
      ] }),
      split({ eyebrow: 'On show', title: 'Work worth sharing', image: photo('brush-painting'), side: 'left', button: ['See upcoming events', '/events'],
        text: ['Student art fills the hallways, and an evening show each May brings it all together. Choirs sing at chapel, in nursing homes and at the Christmas Program.'] }),
      invite('See our students perform', 'Concerts and plays are open to the community. Save a seat, or come and visit during the school day.'),
    ],
  },
  {
    title: 'Discipleship', slug: 'discipleship', description: 'How students learn, question and live out their faith: chapel, Bible, small groups and service.',
    sections: (photo) => [
      hero({ eyebrow: 'Student Life', title: 'Discipleship', intro: 'We want students to know God, not only know about him.', image: photo('open-bible') }),
      split({ eyebrow: 'Every week', title: 'Faith you can see in the schedule', image: photo('uniform-class-looking-up'),
        text: ['Discipleship is not a separate program here. It is part of how the week runs, and teachers live it in front of their students.'],
        points: ['Chapel every Wednesday, led by students and pastors', 'Bible class in every grade', 'Small groups with a teacher from sixth grade on'], icon: 'cross' }),
      cards({ title: 'Serving other people', items: [
        { title: 'Service days', body: 'Twice a year the whole school spends the day helping neighbors and local ministries.', image: photo('service-cleanup') },
        { title: 'Class projects', body: 'Each class adopts one need in the community and sticks with it all year.', image: photo('drawing-together') },
        { title: 'Mission trips', body: 'High school students can join a one-week trip each summer.', image: photo('round-table-study') },
      ] }),
      questions('Questions parents ask', [
        ['What do you teach about God and the Bible?', 'We teach historic Christian belief. Our statement of faith is in every enrollment packet, and we are glad to talk it through.'],
        ['What if my child has doubts?', 'Good questions are welcome. Teachers listen, take them seriously and open Scripture with students.'],
      ]),
      invite('Join us for chapel', 'Parents and visiting families are welcome any Wednesday morning.'),
    ],
  },
  {
    title: 'Privacy Policy', slug: 'privacy-policy', description: 'What information this website collects and how it is used.',
    sections: (_photo, school) => [
      hero({ eyebrow: 'Policies', title: 'Privacy policy', intro: 'What we collect on this website, why, and the choices you have.' }),
      ...policy(SAMPLE, [
        ['Information you give us', [`When you fill in a form on this website, ${school} receives what you enter, such as your name, email address, phone number and your child’s grade.`]],
        ['How we use it', ['We use this information to answer your questions, arrange visits and process applications. We do not sell it.']],
        ['Information collected automatically', ['Like most websites, this one may record which pages are visited and the type of device used. This helps us improve the site.']],
        ['Children’s privacy', ['Forms on this website are meant for parents and guardians. Please contact us if you believe a child has sent us personal information.']],
        ['Contact us', ['To ask what information we hold about your family, or to have it corrected or removed, contact the school office.']],
      ]),
    ],
  },
  {
    title: 'Accessibility', slug: 'accessibility', description: 'How we work to make this website usable for everyone, and how to get help.',
    sections: (_photo, school) => [
      hero({ eyebrow: 'Policies', title: 'Accessibility', intro: 'Everyone should be able to use this website.' }),
      ...policy(SAMPLE, [
        ['Our commitment', [`${school} wants this website to work for people of all abilities, including those who use screen readers, keyboards or other assistive tools.`]],
        ['What we aim for', ['We use the Web Content Accessibility Guidelines (WCAG) 2.1, level AA, as our goal, and we review the site as it changes.']],
        ['If something doesn’t work', ['Tell us which page you were on and what happened. We will get you the information another way and work on a fix.']],
        ['Contact us', ['Call or email the school office, or use the form on our Contact page.']],
      ]),
    ],
  },
]

const l = (label: string, to: string) => ({ label, link: url(to) })

/** Logo left, four menus right. Everything a family looks for sits under one of them. */
export const schoolboxMenus = () => ({
  menu: [
    { label: 'About', kind: 'dropdown', links: [l('Our school', '/about'), l('Our team', '/staff'), l('News', '/news'), l('Events', '/events'), l('Contact us', '/contact')] },
    { label: 'Admissions', kind: 'dropdown', links: [l('How to apply', '/admissions'), l('Schedule a visit', VISIT), l('Tuition and aid', '/tuition-and-aid'), l('Request information', '/inquire'), l('Apply now', '/apply')] },
    { label: 'Academics', kind: 'dropdown', links: [l('Academics overview', '/programs'), l('Elementary', '/elementary'), l('Middle School', '/middle-school'), l('High School', '/high-school')] },
    { label: 'Student Life', kind: 'dropdown', links: [l('Life at our school', '/student-life'), l('Athletics', '/athletics'), l('Fine arts', '/fine-arts'), l('Discipleship', '/discipleship')] },
  ],
  headerButton: { label: 'Schedule a visit', link: url(VISIT) },
  footerColumns: [
    { heading: 'Explore', links: [l('About', '/about'), l('Admissions', '/admissions'), l('Academics', '/programs'), l('Student Life', '/student-life')] },
    { heading: 'Families', links: [l('Schedule a visit', VISIT), l('Events', '/events'), l('News', '/news'), l('Parent resources', '/parents')] },
  ],
  legalLinks: [l('Privacy policy', '/privacy-policy'), l('Accessibility', '/accessibility'), l('Staff sign in', '/admin')],
})

/** Files on the Parent resources page (made by hand, in demo-files/; each says it is a sample). */
export const SCHOOLBOX_FILES = {
  'curriculum-guide': 'Curriculum Guide',
  'family-handbook': 'Family Handbook',
  'lunch-menu': 'Lunch Menu',
  'supply-lists': 'School Supply Lists',
  'uniform-guide': 'Uniform Guide',
}

export const schoolboxResources = (file: (name: keyof typeof SCHOOLBOX_FILES) => number) => {
  const go = (icon: string, label: string, description: string, to: string) => ({ icon, label, description, link: url(to) })
  const get = (icon: string, label: string, description: string, name: keyof typeof SCHOOLBOX_FILES) => ({ icon, label, description, link: { type: 'document', document: file(name) } })
  return [
    { heading: 'Everyday needs', links: [
      go('dollar', 'Pay tuition', 'Make a payment or change your plan.', '/pay-tuition'),
      get('food', 'Lunch menu', 'Four weeks of lunches, and how to order.', 'lunch-menu'),
      go('phone', 'Report an absence', 'Let the front office know by 8:30 a.m.', '/contact'),
    ] },
    { heading: 'Guides and handbooks', links: [
      get('book', 'Curriculum guide', 'What students learn in each grade.', 'curriculum-guide'),
      get('document', 'Family handbook', 'Hours, pickup, health and conduct.', 'family-handbook'),
      get('people', 'Uniform guide', 'What to wear, Monday through Friday.', 'uniform-guide'),
      get('pencil', 'School supply lists', 'What to bring on the first day, by grade.', 'supply-lists'),
    ] },
    { heading: 'Help for your family', links: [
      go('heart', 'Apply for financial aid', 'How aid works and when to apply.', '/tuition-and-aid'),
      go('email', 'Contact a teacher', 'Find any member of our team.', '/staff'),
      go('chat', 'Ask the front office', 'Send a question and we will write back.', '/contact'),
    ] },
  ]
}
