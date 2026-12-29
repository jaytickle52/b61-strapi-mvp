/*
 * What the app receives from the school websites platform. The other side is
 * payload/src/app-api/shape.ts; keep the two in step. Fields are only ever
 * added there, never renamed, because phones keep old versions of the app.
 */
export type LinkItem = { label: string; url: string }

export type Grade = { value: string; label: string }

export type SchoolConfig = {
  slug: string
  name: string
  logo: string | null
  icon: string | null
  primaryColor: string
  logoOnDark: string | null
  tagline: string | null
  timezone: string
  website: string | null
  calendarFeed: string | null
  contact: { address: string | null; phone: string | null; email: string | null }
  theme: {
    tone: 'light' | 'dark'
    primary: string
    secondary: string
    accent: string
    paper: string
    background: string
    text: string
    headingFont: string
    bodyFont: string
    uiFont: string
  }
  /** What parents can pick from. Empty: don't ask. */
  grades: Grade[]
  /** Parents can sign in to see what's needed from their family. */
  toDo?: boolean
  /** Parent resources: the handbook, the lunch menu, forms. */
  families: { heading: string | null; links: (LinkItem & { detail: string | null })[] }[]
  social: { platform: string; url: string }[]
}

export type Photo = { alt: string; small: string | null; medium: string | null; large: string | null }
export type Announcement = {
  id: number | string
  title: string
  message: string | null
  style: 'standard' | 'urgent' | 'celebrate'
  startsAt: string
  endsAt: string | null
  button: LinkItem | null
}
export type Category = { slug: string; name: string }
export type NewsItem = { slug: string; title: string; date: string | null; summary: string | null; photo: Photo | null; categories: Category[]; grades: string[] }
export type NewsPage = { news: NewsItem[]; page: number; totalPages: number; categories: Category[] }
export type NewsPost = NewsItem & { html: string | null; url: string | null }
export type SchoolEvent = {
  slug: string
  title: string
  allDay: boolean
  startsAt: string
  endsAt: string | null
  firstDay: string
  lastDay: string
  when: string
  location: string | null
  summary: string | null
  photo: Photo | null
  /** Labels; empty for the whole school. */
  grades: string[]
}
/** `url` is empty for parents-only items: they have no page to share. */
export type EventDetail = SchoolEvent & { html: string | null; url: string | null }
export type Person = {
  id: number | string
  name: string
  role: string
  department: string | null
  email: string | null
  phone: string | null
  photo: Photo | null
  html: string | null
}
/** The weekly message, already picked for this family's grades. Grades are labels; empty for the whole school. */
export type ThisWeek = {
  label: string
  /** Its Monday. */
  week: string
  todos: { kind?: 'do' | 'sign' | 'signup'; title: string; url: string | null; dueOn: string; grades: string[] }[]
  parts: { name: string; about: string | null; grades: string[]; html: string }[]
  days: { day: string; lunch: string | null; events: { title: string; time: string | null; place: string | null; grades: string[] }[] }[]
}
/** Something needed from this family. */
export type ToDo = {
  id: string
  kind: 'do' | 'sign' | 'signup'
  title: string
  dueOn: string
  done: boolean
  html: string
  /** First names of the children it's for. */
  children: string[]
  /** Spots this family has. */
  mine: string[]
  /** Spots still open. */
  left: number
  /** The family's own page, where they answer. */
  page: string
}
export type FamilyToDo = { email: string; today: string; toDo: ToDo[] }
