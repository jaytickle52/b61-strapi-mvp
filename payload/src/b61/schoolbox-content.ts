import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'
import type { School } from '../payload-types'
import { addDays, ymd, zoned } from '../events/time'
import { fetchPhoto } from '../mcp/photos'
import { plainToRich } from './kit/plain'
import { FEATURE_IMAGES, START_FORM, featuresPage } from './schoolbox-features'
import { SCHOOLBOX_FILES, SCHOOLBOX_PAGES, schoolboxMenus, schoolboxResources } from './schoolbox-pages'
import { infoPacket, tuitionPacket } from '../templates/packets'
import { schoolboxProgram, schoolboxPrograms, type ProgramCopy } from '../templates/schoolbox-programs'

/*
 * The rest of the Schoolbox demo school (Banner Christian School): a staff
 * directory with bios and headshots, events that are always ahead of today,
 * and full program pages. Everyone and everything here is made up. Runs on
 * every build and only fills gaps: a person, event or page someone has changed
 * by hand is left as it is (except an event whose date has passed, which moves
 * to its next date so the demo never looks empty).
 */

const HEADSHOT = (id: string) => `https://images.unsplash.com/photo-${id}?w=1000&h=1250&fit=facearea&facepad=3.2&fm=jpg&q=80`

type DemoPerson = { name: string; role: string; department: string; bio: string; alt: string; photo: string; credit: string }

/** Headshots are free Unsplash portraits (Unsplash License) standing in for invented people. */
const PEOPLE: DemoPerson[] = [
  { name: 'Dr. Laura Bennett', role: 'Head of School', department: 'Administration', photo: '1573497019940-1c28c88b4f3e', credit: 'Christina @ wocintechchat.com / Unsplash', alt: 'Laura Bennett, smiling, in a striped blazer',
    bio: 'Laura has led Christian schools for fifteen years. She started out teaching fourth grade, and she still reads aloud to a class every Friday.\nShe meets with every new family before the first day of school, and her door is open most mornings from 7:30.\nLaura and her husband, Tom, have three children, all Banner Christian graduates.' },
  { name: 'David Park', role: 'Director of Admissions', department: 'Admissions', photo: '1790575546912-96a69a9f6ded', credit: 'Vitaly Gariev / Unsplash', alt: 'David Park, smiling, in a blazer and light blue shirt',
    bio: 'David hosts every visit himself. He will walk you through classrooms, introduce you to teachers and answer the questions you have been saving up.\nBefore joining Banner Christian he taught middle school history for eight years. He and his wife have two children in the Elementary school.' },
  { name: 'Monica Reed', role: 'Elementary Principal', department: 'Elementary', photo: '1573497161161-c3e73707e25c', credit: 'Christina @ wocintechchat.com / Unsplash', alt: 'Monica Reed, smiling, in glasses and a blue top',
    bio: 'Monica knows the name of every child in the Elementary school by the end of the first week. She trained as a reading specialist and leads the phonics program for kindergarten through second grade.\nYou will find her at the front door each morning, whatever the weather.' },
  { name: 'Emily Carter', role: '2nd Grade Teacher', department: 'Elementary', photo: '1780733059130-fd07a8bc5256', credit: 'Md Ishak Rahman / Unsplash', alt: 'Emily Carter, smiling, in a plaid blazer',
    bio: 'Emily has taught second grade for nine years. Her class raises monarch butterflies every fall and writes a letter to a grandparent every month.\nShe wants each of her students to leave her room loving books and sure that God made them on purpose.' },
  { name: 'Robert Hayes', role: 'Middle School Principal', department: 'Middle School', photo: '1780733058106-1126f2c42c0d', credit: 'Md Ishak Rahman / Unsplash', alt: 'Robert Hayes, smiling, in a light blue blazer and glasses',
    bio: 'Robert has spent twenty-two years with middle schoolers and would not trade them for any other age. He leads the sixth grade retreat and eats lunch in the cafeteria every day.\nHe believes these are the years when faith becomes a student’s own, and he builds the school day around that.' },
  { name: 'Rachel Morgan', role: 'Middle School English', department: 'Middle School', photo: '1701096374092-bb70915fdc5c', credit: 'Troy Spoelma / Unsplash', alt: 'Rachel Morgan, smiling outdoors, in a blazer',
    bio: 'Rachel teaches seventh and eighth grade English and runs the school newspaper. Her students write every day and read a full novel every six weeks.\nShe also coaches the speech and debate team.' },
  { name: 'Daniel Ruiz', role: 'High School Math', department: 'High School', photo: '1705645930353-0e335311ef20', credit: 'Danny Postma / Unsplash', alt: 'Daniel Ruiz in a blue button-down shirt',
    bio: 'Daniel worked as a civil engineer before he became a teacher. He teaches geometry through calculus and brings real bridge plans to class.\nHe holds an open study hour every Tuesday and Thursday after school.' },
  { name: 'Andrew Flores', role: 'High School Science', department: 'High School', photo: '1771898343647-bd979ad8cca5', credit: 'Diego Suarez / Unsplash', alt: 'Andrew Flores, smiling, in a white shirt',
    bio: 'Andrew teaches biology and chemistry and leads the senior research project. His students present their work to families each spring.\nHe wants students to see that careful science and deep faith belong together.' },
  { name: 'Marcus Johnson', role: 'Chaplain and Student Life', department: 'Student Life', photo: '1769636929261-e913ed023c83', credit: 'Jadon Johnson / Unsplash', alt: 'Marcus Johnson, smiling, in a dark cardigan',
    bio: 'Marcus plans weekly chapel, leads the student worship team and meets with students who need someone to talk to.\nHe organizes the service days that every grade takes part in twice a year.' },
  { name: 'Hannah Lewis', role: 'Fine Arts Director', department: 'Student Life', photo: '1592275772614-ec71b19e326f', credit: 'Doug Bagg / Unsplash', alt: 'Hannah Lewis, laughing, in a tan jacket',
    bio: 'Hannah directs the choirs and the spring musical, and teaches art to every Elementary class.\nShe has a simple rule: every student who wants to be on stage gets a part.' },
]

/** The two people the first seed made, with the one-line bio they had (David's in today's wording). Only that bio is replaced. */
const OLD_BIOS: Record<string, string> = {
  'Dr. Laura Bennett': 'Laura has led Christian schools for fifteen years.',
  'David Park': 'David hosts every visit himself.',
}

const textOf = (v: any): string => (v && typeof v === 'object' ? (typeof v.text === 'string' ? v.text : Object.values(v).map(textOf).join('')) : '')

type Ctx = { payload: Payload; school: School; mine: any }

async function headshot({ payload, school }: Ctx, p: DemoPerson, slug: string): Promise<number | null> {
  const name = `staff-${slug}`
  const found = await payload.find({ collection: 'media', where: { and: [{ school: { equals: school.id } }, { filename: { contains: name } }] }, limit: 1, depth: 0, overrideAccess: true })
  if (found.docs[0]) return found.docs[0].id as number
  try {
    const file = await fetchPhoto(HEADSHOT(p.photo))
    const doc = await payload.create({
      collection: 'media',
      data: { school: school.id, alt: p.alt, credit: p.credit, focalX: 50, focalY: 40 } as any,
      file: { data: file.data, mimetype: file.mimetype, name: `${name}.jpg`, size: file.data.length },
      overrideAccess: true,
    })
    return doc.id as number
  } catch (e: any) {
    // No network (a local build): the person shows without a photo, and the next build tries again.
    payload.logger.warn(`[b61] Demo headshot for ${p.name}: ${e.message}`)
    return null
  }
}

async function ensurePeople(ctx: Ctx) {
  const { payload, school, mine } = ctx
  const have = (await payload.find({ collection: 'staff', where: mine, pagination: false, depth: 0, draft: true, overrideAccess: true })).docs as any[]
  for (const p of PEOPLE) {
    const slug = p.name.toLowerCase().replace(/^dr\. /, '').replace(/[^a-z]+/g, '-')
    const now = have.find((d) => d.name === p.name)
    if (now?.photo && now?.department) {
      if (!(OLD_BIOS[p.name] && textOf(now.bio).trim() === OLD_BIOS[p.name])) continue
    }
    const photo = now?.photo ?? (await headshot(ctx, p, slug))
    if (!now) {
      const { name, role, department } = p
      await payload.create({ collection: 'staff', data: { school: school.id, name, role, department, bio: plainToRich(p.bio), ...(photo ? { photo } : {}), _status: 'published' } as any, overrideAccess: true })
      continue
    }
    const data: any = {}
    if (photo && !now.photo) data.photo = photo
    if (!now.department) data.department = p.department
    if (OLD_BIOS[p.name] && textOf(now.bio).trim() === OLD_BIOS[p.name]) data.bio = plainToRich(p.bio)
    if (!Object.keys(data).length) continue
    // An unpublished edit stays a draft, unless its words are still the starter bio (nothing to keep).
    const draft = now._status === 'draft' && !data.bio
    await payload.update({ collection: 'staff', id: now.id, data: { ...data, ...(draft ? {} : { _status: 'published' }) }, draft, overrideAccess: true })
  }
}

/** `on`: month, then the week of that month and the weekday (0 = Sunday), so dates land on sensible days every year. */
type DemoEvent = { slug: string; title: string; on: [number, number, number]; hour: number; hours?: number; location: string; audience: 'public' | 'parents'; summary: string; photo?: string }

const EVENTS: DemoEvent[] = [
  { slug: 'kindergarten-preview', title: 'Kindergarten Preview Morning', on: [1, 3, 4], hour: 9, hours: 2, location: 'Elementary building', audience: 'public', photo: 'circle-time', summary: 'Bring your rising kindergartner to meet the teachers, hear a story and try a classroom activity.' },
  { slug: 'grandparents-day', title: 'Grandparents’ Day', on: [2, 2, 5], hour: 9, hours: 3, location: 'Main campus', audience: 'public', photo: 'drawing-together', summary: 'Grandparents and special friends join students for chapel, classroom visits and coffee.' },
  { slug: 'science-fair', title: 'Science Fair Open Evening', on: [3, 1, 4], hour: 18, hours: 2, location: 'Gymnasium', audience: 'public', photo: 'science-goggles', summary: 'Middle and high school students present their projects. Families and neighbors are welcome.' },
  { slug: 'spring-musical', title: 'Spring Musical', on: [4, 3, 5], hour: 19, hours: 2, location: 'Auditorium', audience: 'public', photo: 'uniform-line-up', summary: 'Two nights, forty students and a live pit band. Tickets are free; reserve seats at the front office.' },
  { slug: 'field-day', title: 'Field Day', on: [5, 3, 5], hour: 9, hours: 4, location: 'Athletic fields', audience: 'public', photo: 'playground-recess', summary: 'Relays, tug of war and popsicles for every grade. Parent volunteers needed.' },
  { slug: 'summer-visit-days', title: 'Summer Visit Days', on: [7, 2, 2], hour: 10, hours: 1, location: 'Front office', audience: 'public', photo: 'hallway-artwork', summary: 'See the classrooms, meet David Park from admissions and get your questions answered.' },
  { slug: 'meet-the-teacher', title: 'Meet the Teacher Night', on: [8, 2, 4], hour: 17, hours: 2, location: 'Main campus', audience: 'public', photo: 'teacher-at-board', summary: 'Find your classroom, drop off supplies and say hello before the first day of school.' },
  { slug: 'fall-open-house', title: 'Fall Open House', on: [10, 3, 2], hour: 18, hours: 2, location: 'Main campus', audience: 'public', photo: 'smiling-uniform-kids', summary: 'Walk the campus, sit in on a sample lesson and talk with current parents.' },
  { slug: 'christmas-program', title: 'Christmas Program', on: [12, 2, 4], hour: 18, hours: 2, location: 'Auditorium', audience: 'public', photo: 'uniform-class-looking-up', summary: 'Every Elementary class sings, and the high school choir closes the evening.' },
  { slug: 'report-cards', title: 'Report Cards Go Home', on: [1, 4, 5], hour: 15, location: 'Classrooms', audience: 'parents', summary: 'Look for the envelope in your child’s folder. Sign and return the slip by Tuesday.' },
  { slug: 'parent-prayer', title: 'Parent Prayer Breakfast', on: [2, 1, 3], hour: 7, hours: 1, location: 'Library', audience: 'parents', summary: 'Coffee, breakfast and prayer for our students and teachers. Drop in for as long as you can stay.' },
  { slug: 'picture-day', title: 'Spring Picture Day', on: [3, 2, 2], hour: 8, location: 'Gymnasium', audience: 'parents', summary: 'Students may wear dress clothes instead of the uniform. Order forms go home the week before.' },
  { slug: 'carpool-changes', title: 'New Carpool Route Begins', on: [8, 4, 1], hour: 7, location: 'East entrance', audience: 'parents', summary: 'Enter from Banner Lane and follow the cones. Please keep your name card on the dash.' },
]

/** The next time `on` comes round, as a day (YYYY-MM-DD) in the school's time zone, never today or earlier. */
export function nextDay(on: [number, number, number], today = ymd(new Date())): string {
  const [month, week, weekday] = on
  for (let year = Number(today.slice(0, 4)); ; year++) {
    const first = `${year}-${String(month).padStart(2, '0')}-01`
    const shift = (weekday - new Date(`${first}T12:00:00Z`).getUTCDay() + 7) % 7
    const day = addDays(first, shift + (week - 1) * 7)
    if (day > today) return day
  }
}

async function ensureEvents({ payload, school, mine }: Ctx, photo: (name: string) => number | undefined) {
  const have = (await payload.find({ collection: 'events', where: mine, pagination: false, depth: 0, draft: true, overrideAccess: true })).docs as any[]
  const today = ymd(new Date())
  for (const e of EVENTS) {
    const now = have.find((d) => d.slug === e.slug)
    if (now && ymd(now.startsAt) >= today) continue
    // Taken off the site by hand: leave it off.
    if (now && now._status === 'draft') continue
    const day = nextDay(e.on, today)
    const when = { startsAt: zoned(day, e.hour).toISOString(), endsAt: e.hours ? zoned(day, e.hour + e.hours).toISOString() : null }
    if (now) {
      await payload.update({ collection: 'events', id: now.id, data: { ...when, _status: 'published' } as any, overrideAccess: true })
      continue
    }
    const image = e.photo ? photo(e.photo) : undefined
    await payload.create({
      collection: 'events',
      data: { school: school.id, title: e.title, slug: e.slug, generateSlug: false, ...when, location: e.location, audience: e.audience, summary: e.summary, description: plainToRich(e.summary), ...(image ? { image } : {}), _status: 'published' } as any,
      overrideAccess: true,
    })
  }
}

export const PROGRAM_COPY: Record<string, ProgramCopy> = {
  elementary: {
    name: 'Elementary', grades: 'Grades K–5', photos: { hero: 'circle-time', side: 'coloring-table', day: 'drawing-together' },
    intro: 'Children leave fifth grade reading well, asking good questions and knowing they are loved by God and by their teachers.',
    heading: 'A strong start, one child at a time.',
    lead: 'The early years set the pattern for everything after. Classes stay small, so teachers notice when a child is ready to move ahead and when one needs another week.',
    parts: [
      { title: 'Reading comes first.', text: 'Every morning opens with phonics, reading aloud and writing. Most students read on their own by the end of first grade, and a reading specialist works with any child who needs more time.' },
      { title: 'Faith in the middle of the day, not the edge of it.', text: 'Students memorize Scripture, pray for one another and hear a Bible lesson each day. The same truths come up again in history, science and on the playground.' },
    ],
    points: ['One teacher and one aide in every K–2 classroom', 'Art, music, Spanish and PE every week', 'Two recesses a day, outside whenever we can'],
    close: 'By fifth grade, students give a short talk to their class each month. They are ready for middle school, and they know it.',
    outcomes: { heading: 'What your child will gain', items: [
      { icon: 'book', title: 'A love of reading', body: 'Children read every day, at school and at home, from books worth reading.' },
      { icon: 'chart', title: 'Confidence with numbers', body: 'Math facts are mastered early, then put to work on real problems.' },
      { icon: 'heart', title: 'Kindness that shows', body: 'Students learn to include others, tell the truth and make things right.' },
    ] },
    day: { heading: 'A day in 2nd grade', rows: ['8:00  Morning prayer and calendar', '8:30  Phonics, reading and writing', '10:15  Recess and snack', '10:45  Math', '12:00  Lunch and recess', '1:00  Bible, then science or history', '2:15  Art, music, Spanish or PE'] },
  },
  'middle-school': {
    name: 'Middle School', grades: 'Grades 6–8', photos: { hero: 'whiteboard-boy', side: 'science-goggles', day: 'tablet-teamwork' },
    intro: 'Students grow more independent here, with teachers close by who know them well and expect a lot of them.',
    heading: 'Room to grow, and people to lean on.',
    lead: 'Middle school brings new friends, harder questions and more homework. Each student has an advisor who checks in every week, so no one goes through it unnoticed.',
    parts: [
      { title: 'Learning to think for themselves.', text: 'Students move between subject teachers for the first time. They learn to take notes, plan a week and defend an idea in class. Eighth graders may take Algebra I for high school credit.' },
      { title: 'A faith of their own.', text: 'Weekly chapel and small groups give students a place to ask honest questions. Teachers take those questions seriously and open Scripture with them.' },
    ],
    points: ['A weekly advisor meeting for every student', 'Robotics, choir, art, and speech and debate', 'Volleyball, basketball, soccer and cross country'],
    close: 'Eighth grade ends with a capstone project and a three-day service trip. Students come home taller in more ways than one.',
    outcomes: { heading: 'What your child will gain', items: [
      { icon: 'pencil', title: 'Habits that last', body: 'Students learn to plan their time, study well and ask for help.' },
      { icon: 'chat', title: 'A clear voice', body: 'They write every day and speak in front of others every month.' },
      { icon: 'people', title: 'Good friendships', body: 'Retreats, teams and small groups help students find their people.' },
    ] },
    day: { heading: 'A day in 7th grade', rows: ['8:00  Advisory or chapel', '8:30  English and history', '10:15  Break', '10:30  Math and science', '12:15  Lunch', '1:00  Bible', '1:45  Elective: robotics, choir or art', '2:30  Study hall or PE'] },
  },
  'high-school': {
    name: 'High School', grades: 'Grades 9–12', photos: { hero: 'teens-portrait-class', side: 'teens-writing', day: 'round-table-study' },
    intro: 'Graduates are ready for college or work, able to explain what they believe, and used to serving other people.',
    heading: 'Ready for what comes next.',
    lead: 'High school goes fast. Students here are known by the adults around them, and from ninth grade on they have a plan for where they are headed.',
    parts: [
      { title: 'Serious academics, real support.', text: 'Students choose from honors and dual-credit courses in English, math, science and history. A college counselor meets with every student and family each year, starting in the fall of ninth grade.' },
      { title: 'Leaders who serve.', text: 'Upperclassmen mentor younger students and help plan chapel. Every senior designs a service project and carries it through from the first idea to the last day.' },
    ],
    points: ['Honors and dual-credit courses', 'A senior research project presented to families', 'Varsity athletics, choir, theater and student council'],
    close: 'At graduation, a teacher speaks about each senior by name. After four years, they have plenty to say.',
    outcomes: { heading: 'What your student will gain', items: [
      { icon: 'school', title: 'Ready for college', body: 'Strong writing, solid math and the study habits to handle both.' },
      { icon: 'star', title: 'Practice leading', body: 'Teams, clubs and service projects put students in charge of real work.' },
      { icon: 'cross', title: 'A faith that holds', body: 'Students can say what they believe, and why, to someone who disagrees.' },
    ] },
    day: { heading: 'A day in 11th grade', rows: ['8:00  Bible or chapel', '8:50  American literature', '9:45  Pre-calculus', '10:40  Chemistry lab', '12:00  Lunch and clubs', '12:45  U.S. history (dual credit)', '1:45  Elective: theater, art or computer science', '3:15  Practice or rehearsal'] },
  },
}

/** The one-section page each program started as (the 19 Nov move to pages, or a fresh seed). */
const isStub = (doc: any) => (doc.sections ?? []).length === 1 && ['b61Prose', 'b61CardGrid'].includes(doc.sections[0].blockType)

async function ensurePrograms({ payload, school, mine }: Ctx, photo: (name: string) => number | undefined) {
  const slugs = [...Object.keys(PROGRAM_COPY), 'programs']
  const pages = (await payload.find({ collection: 'pages', where: { and: [mine, { slug: { in: slugs } }] }, pagination: false, depth: 0, draft: true, overrideAccess: true })).docs as any[]
  for (const page of pages) {
    if (!isStub(page)) continue
    const copy = PROGRAM_COPY[page.slug]
    const sections = copy ? schoolboxProgram(copy, photo) : schoolboxPrograms(school.name, photo)
    await payload.update({ collection: 'pages', id: page.id, data: { sections, _status: 'published' } as any, overrideAccess: true, context: { b61AllowDelete: true } })
  }
}

/** Admissions, Student Life and the footer's policy pages: made once, then left to edit. */
async function ensurePages({ payload, school, mine }: Ctx, photo: (name: string) => number | undefined) {
  const have = new Set(((await payload.find({ collection: 'pages', where: mine, pagination: false, depth: 0, draft: true, overrideAccess: true, select: { slug: true } })).docs as any[]).map((d) => d.slug))
  for (const page of SCHOOLBOX_PAGES) {
    if (have.has(page.slug)) continue
    await payload.create({
      collection: 'pages',
      data: { school: school.id, title: page.title, slug: page.slug, generateSlug: false, meta: { description: page.description }, sections: page.sections(photo, school.name), _status: 'published' } as any,
      overrideAccess: true,
    })
  }
}

/**
 * The sample tuition packet (src/packets), made once. Its prices are made up,
 * like the school. A real packet's address ends in random letters; this one is
 * plain because it is for showing.
 */
async function ensurePacket({ payload, school, mine }: Ctx, photo: (name: string) => number | undefined) {
  const slug = 'tuition-and-aid-packet'
  const there = await payload.find({ collection: 'pages', where: { and: [mine, { slug: { equals: slug } }] }, limit: 1, depth: 0, draft: true, overrideAccess: true, select: { slug: true } })
  if (there.docs[0]) return
  const staff = (await payload.find({ collection: 'staff', where: { and: [mine, { name: { equals: 'Dr. Laura Bennett' } }] }, limit: 1, depth: 0, overrideAccess: true })).docs[0]
  const sections = tuitionPacket(school.name, {
    year: '2027–28',
    head: { name: 'Dr. Laura Bennett', role: 'Head of School', photo: (staff?.photo as number | null) ?? photo('teacher-at-board') },
    admissions: { name: 'David Park', role: 'Director of Admissions' },
    cover: photo('backpack-friends'),
    grades: [
      { name: 'Kindergarten', detail: 'Full day, five days a week', amount: 8400 },
      { name: 'Grades 1–5', amount: 8900 },
      { name: 'Grades 6–8', amount: 9600 },
      { name: 'Grades 9–12', amount: 10400 },
    ],
    payments: 10,
    secondChild: 10,
    thirdChild: 20,
    fees: [
      { name: 'Application fee', detail: 'Once, for each new student', amount: 75 },
      { name: 'Enrollment deposit', detail: 'Holds your place and counts toward tuition', amount: 250 },
      { name: 'Books and classroom supplies', amount: 0 },
    ],
    aidShare: 'About a third',
    aidDue: 'March 1',
    aidDecision: 'April 15',
    quote: { text: 'We almost didn’t call because we assumed we couldn’t afford it. I’m so glad we did.', who: 'Parent of a 2nd and a 5th grader' },
  })
  await payload.create({
    collection: 'pages',
    data: { school: school.id, title: 'Tuition and Aid Packet', slug, generateSlug: false, isPacket: true, meta: { description: 'What it costs, what it covers and how we can help.' }, sections, _status: 'published' } as any,
    overrideAccess: true,
  })
}

/** The sample info packet, made once, with the same people and traditions the rest of the demo has. */
async function ensureInfoPacket({ payload, school, mine }: Ctx, photo: (name: string) => number | undefined) {
  const slug = 'info-packet'
  const there = await payload.find({ collection: 'pages', where: { and: [mine, { slug: { equals: slug } }] }, limit: 1, depth: 0, draft: true, overrideAccess: true, select: { slug: true } })
  if (there.docs[0]) return
  const staff = (await payload.find({ collection: 'staff', where: mine, pagination: false, depth: 0, overrideAccess: true })).docs
  const face = (name: string) => (staff.find((s) => s.name === name)?.photo as number | null | undefined) ?? undefined
  const more = ([
    ['girls-soccer-field', 'Every middle schooler who tries out makes the team'],
    ['cactus-mural', 'Student art fills the hallways'],
    ['service-cleanup', 'The whole school serves together twice a year'],
    ['tablet-teamwork', 'Robotics starts in sixth grade'],
    ['basketball-gym', 'Home games are free, and grandparents get loud'],
  ] as const).flatMap(([name, caption]) => (photo(name) ? [{ image: photo(name)!, caption }] : []))
  const sections = infoPacket(school.name, {
    cover: photo('smiling-uniform-kids'),
    head: { name: 'Dr. Laura Bennett', role: 'Head of School', photo: face('Dr. Laura Bennett') ?? photo('high-five') },
    day: {
      title: 'A Wednesday in second grade',
      intro: 'Not a special day. Just a normal one.',
      moments: [
        { marker: '7:45', title: 'At the front door', text: 'Monica Reed, our Elementary principal, is there every morning, whatever the weather. She says good morning to each child by name.', image: photo('hallway-artwork') },
        { marker: '8:15', title: 'Chapel', text: 'Older students lead the singing. Parents are welcome any Wednesday, coffee in hand.', image: photo('uniform-class-looking-up') },
        { marker: '9:00', title: 'Reading and writing', text: 'Phonics in small groups, then letters. Every month, each child in Emily Carter’s class writes to a grandparent.', image: photo('two-girls-writing') },
        { marker: '10:15', title: 'Recess', text: 'Outside, unless it is pouring. Nobody plays alone for long.', image: photo('playground-recess') },
        { marker: '2:15', title: 'Art', text: 'Paint on the table, paint on the sleeves. The best work goes up in the hallway, and all of it goes home.', image: photo('brush-painting') },
        { marker: '3:00', title: 'Home again', text: 'Your child leaves with a book to read and something to tell you at dinner. In the fall, it is usually the monarch butterflies.' },
      ],
    },
    teachers: [
      { name: 'Monica Reed', role: 'Elementary Principal', text: 'Knows every Elementary child’s name by the end of the first week.', photo: face('Monica Reed') },
      { name: 'Emily Carter', role: '2nd Grade Teacher', text: 'Raises monarch butterflies with her class every fall.', photo: face('Emily Carter') },
      { name: 'Robert Hayes', role: 'Middle School Principal', text: 'Has spent 22 years with middle schoolers and would not trade them.', photo: face('Robert Hayes') },
      { name: 'Daniel Ruiz', role: 'High School Math', text: 'Was a civil engineer first. He still brings real bridge plans to class.', photo: face('Daniel Ruiz') },
    ],
    years: {
      intro: 'The years go quickly. Here is some of what they hold.',
      moments: [
        { marker: 'Age 5', title: 'A hand to hold', text: 'On the first day of school, every kindergartner walks in beside a senior. They read together and eat lunch together all year.', image: photo('circle-time') },
        { marker: 'Age 8', title: 'A reader', text: 'The hard work of phonics is done. Now there are favorite authors, and a flashlight under the covers.', image: photo('drawing-together') },
        { marker: 'Age 12', title: 'Good questions', text: 'An advisor checks in every week, and small groups make room for doubts. Teachers take them seriously and open Scripture together.', image: photo('whiteboard-boy') },
        { marker: 'Age 15', title: 'Work that matters', text: 'Robotics, chemistry, a part in the musical, a first job. Every student has a plan for what comes next, and adults who ask about it.', image: photo('round-table-study') },
        { marker: 'Age 18', title: 'The hand that holds', text: 'Now they are the senior, walking a kindergartner through the front door. In May, a teacher speaks about each graduate by name. After all these years, there is plenty to say.', image: photo('teens-writing') },
      ],
    },
    numbers: [
      { figure: '16', label: 'students in a typical class' },
      { figure: '96%', label: 'of graduates go on to college' },
      { figure: '1 in 3', label: 'families receive financial aid' },
    ],
    more,
    quote: { text: 'Our son struggled at his last school. Within a year his teacher had him caught up and loving to read.', who: 'Parent of a 4th grader' },
    fit: {
      yes: ['You want faith to be part of the whole school day', 'You want teachers who know your child, and who know you', 'You want to be involved, and to hear from us before small things grow'],
      no: ['You would rather keep faith and school separate', 'Your child needs a full-time special education program, which we can’t offer yet', 'You are looking for a very large school with a team for every sport'],
    },
    visit: 'Come on a normal school day. David Park, our Director of Admissions, hosts every visit himself. You will sit in on a class, meet the teachers and ask us anything. Bring your child along.',
  })
  await payload.create({
    collection: 'pages',
    data: { school: school.id, title: 'Info Packet', slug, generateSlug: false, isPacket: true, meta: { description: 'A look at the years your child could spend here, from the first morning to graduation.' }, sections, _status: 'published' } as any,
    overrideAccess: true,
  })
}

/** The header and footer menus (Jay, 23 Dec 2026), set once: later changes in School settings stay. */
async function ensureMenus({ payload, mine }: Ctx) {
  const s = (await payload.find({ collection: 'school-settings', where: mine, limit: 1, depth: 0, draft: true, overrideAccess: true })).docs[0] as any
  if (!s || (s.menu ?? []).some((m: any) => m.label === 'Admissions')) return
  await payload.update({ collection: 'school-settings', id: s.id, data: { ...s, ...schoolboxMenus(), _status: 'published' } as any, overrideAccess: true, context: { b61AllowDelete: true } })
}

const demoFile = async (name: string, mimetype: string) => {
  const data = await readFile(path.join(process.cwd(), 'src/b61/demo-files', name))
  return { data, mimetype, name, size: data.length }
}

const LOGOS = {
  logo: ['banner-christian-logo.png', 'Banner Christian School: a hanging banner with a cross over an open book'],
  logoOnDark: ['banner-christian-logo-light.png', 'Banner Christian School logo for dark backgrounds'],
  siteIcon: ['banner-christian-icon.png', 'Banner Christian School icon'],
}

/** The school's mark and its Parent resources (Jay, 23 Dec 2026). Each is set only while empty. */
async function ensureLogoAndResources({ payload, school, mine }: Ctx) {
  const s = (await payload.find({ collection: 'school-settings', where: mine, limit: 1, depth: 0, draft: true, overrideAccess: true })).docs[0] as any
  if (!s) return
  const data: any = {}
  if (!s.logo)
    for (const [field, [file, alt]] of Object.entries(LOGOS)) {
      if (s[field]) continue
      const found = await payload.find({ collection: 'media', where: { and: [mine, { alt: { equals: alt } }] }, limit: 1, depth: 0, overrideAccess: true })
      data[field] = (found.docs[0] ?? (await payload.create({ collection: 'media', data: { school: school.id, alt } as any, file: await demoFile(file, 'image/png'), overrideAccess: true }))).id
    }
  if (!s.parentLinks?.length) {
    const ids: Record<string, number> = {}
    for (const [name, title] of Object.entries(SCHOOLBOX_FILES)) {
      const found = await payload.find({ collection: 'documents', where: { and: [mine, { title: { equals: title } }] }, limit: 1, depth: 0, overrideAccess: true })
      ids[name] = (found.docs[0] ?? (await payload.create({ collection: 'documents', data: { school: school.id, title } as any, file: await demoFile(`${name}.pdf`, 'application/pdf'), overrideAccess: true }))).id as number
    }
    data.parentLinks = schoolboxResources((name) => ids[name])
    // The footer's link, while it still has its first name.
    data.footerColumns = (s.footerColumns ?? []).map((c: any) => ({ ...c, links: (c.links ?? []).map((l: any) => (l.label === 'Parents' && l.link?.url === '/parents' ? { ...l, label: 'Parent resources' } : l)) }))
  }
  // The side tab is for the school leader looking at the demo, not a parent: it opens our own Launch Site form.
  // Set with the logo (the first run), or in place of the lone Inquire tab the demo used to have.
  const side = (s.quickLinks ?? []) as any[]
  if ((side.length === 1 && side[0].label === 'Inquire') || (!side.length && data.logo))
    data.quickLinks = [{ label: 'Get Started', icon: 'bolt', link: { type: 'url', url: START_FORM } }]
  if (!Object.keys(data).length) return
  await payload.update({ collection: 'school-settings', id: s.id, data: { ...s, ...data, _status: 'published' } as any, overrideAccess: true, context: { b61AllowDelete: true } })
}

/** The Features page and its side tab: made together, once. */
async function ensureFeatures({ payload, school, mine }: Ctx) {
  const there = await payload.find({ collection: 'pages', where: { and: [mine, { slug: { equals: 'features' } }] }, limit: 1, depth: 0, draft: true, overrideAccess: true, select: { slug: true } })
  if (there.docs[0]) return
  const ids: Record<string, number> = {}
  for (const [name, [file, alt]] of Object.entries(FEATURE_IMAGES)) {
    const found = await payload.find({ collection: 'media', where: { and: [mine, { alt: { equals: alt } }] }, limit: 1, depth: 0, overrideAccess: true })
    ids[name] = (found.docs[0] ?? (await payload.create({ collection: 'media', data: { school: school.id, alt, focalX: 50, focalY: name === 'screens' ? 50 : 0 } as any, file: await demoFile(file, 'image/jpeg'), overrideAccess: true }))).id as number
  }
  const { description, ...page } = featuresPage((name) => ids[name])
  await payload.create({ collection: 'pages', data: { school: school.id, ...page, generateSlug: false, meta: { description }, _status: 'published' } as any, overrideAccess: true })
  const s = (await payload.find({ collection: 'school-settings', where: mine, limit: 1, depth: 0, draft: true, overrideAccess: true })).docs[0] as any
  const side = (s?.quickLinks ?? []) as any[]
  if (!s || side.length > 2 || side.some((l) => l.label === 'Features')) return
  await payload.update({ collection: 'school-settings', id: s.id, data: { ...s, quickLinks: [{ label: 'Features', icon: 'star', link: { type: 'url', url: '/features' } }, ...side], _status: 'published' } as any, overrideAccess: true, context: { b61AllowDelete: true } })
}

export async function ensureSchoolboxContent(payload: Payload, school: School, photo: (name: string) => number | undefined) {
  const ctx: Ctx = { payload, school, mine: { school: { equals: school.id } } }
  await ensurePeople(ctx)
  await ensureEvents(ctx, photo)
  await ensurePrograms(ctx, photo)
  await ensurePages(ctx, photo)
  await ensurePacket(ctx, photo)
  await ensureInfoPacket(ctx, photo)
  await ensureMenus(ctx)
  await ensureLogoAndResources(ctx)
  await ensureFeatures(ctx)
  payload.logger.info(`[b61] Schoolbox demo staff, events and programs ready for ${school.name}`)
}
