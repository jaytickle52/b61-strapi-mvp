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
  /** School is out. Missing in a copy saved by an older app. */
  noSchool?: boolean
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
  /** Grade values they teach. Empty for anyone who isn't a teacher; missing in a copy saved by an older app. */
  teaches?: string[]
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
  /** The family's own page on the web, for when `answer` is missing. */
  page: string
  /** Something to open before marking it done, like a form or a payment. */
  url?: string | null
  /** What it takes to answer in the app. */
  answer?: {
    family: string
    /** Which words were on the screen, so nobody signs ones that changed. */
    words: string
    children: { id: string; firstName: string; yes: boolean | null; signedBy: string | null }[]
    spots: { id: string; label: string; left: number; mine: boolean }[]
  } | null
}
/** What a parent says: yes or no for each child, one spot on or off, or done. */
export type Said = { slip: Record<string, boolean>; name: string; words: string } | { spot: string; on: boolean } | { done: boolean }
export type FamilyChild = { firstName: string; grade: string | null; grades: string[] }
export type FamilyToDo = { email: string; today: string; toDo: ToDo[]; children?: FamilyChild[] }
/** Whether the school's teachers post to classes, and the page they post from. */
export type ClassesOn = { on: boolean; teach: string | null }
export type ClassFile = { id: string; name: string; photo: boolean; /** Works for an hour or two. */ url: string }
export type ClassPost = {
  id: string
  classId: string
  title: string
  html: string
  commentsOn: boolean
  /** The day it's due, when it's homework. */
  due?: string | null
  author: string
  at: string
  files: ClassFile[]
  faces: { id: string; emoji: string; label: string; count: number }[]
  /** The face this parent picked. */
  mine: string | null
  comments: { id: string; name: string; body: string; at: string; mine: boolean }[]
}
/** Homework that isn't past its day yet. `sheet` is one day of a class's weekly sheet: a list of `items` things, whose title says nothing. */
export type Homework = { id: string; classId: string; title: string; html: string; due: string; author: string; files: ClassFile[]; sheet?: boolean; items?: number }
export type ClassChild = { id: string; firstName: string; grade: string | null; classes: string[] }
export type ClassFeed = { timezone: string; children: ClassChild[]; classes: { id: string; name: string; teachers: string[] }[]; more: boolean; posts: ClassPost[]; homework?: Homework[]; messages?: { on: boolean; unread: number } }
/** Something a teacher added to a class's calendar. */
export type ClassEvent = {
  id: string
  title: string
  /** Names of this parent's children's classes it's for. */
  classes: string[]
  allDay: boolean
  startsAt: string
  endsAt: string | null
  firstDay: string
  lastDay: string
  location: string | null
  html: string
  text: string | null
}
/** `grades` are the children's. */
export type ClassEvents = { grades: string[]; events: ClassEvent[] }
/** One of this parent's children's teachers, and the newest thing said. */
export type TeacherTalk = { id: string; name: string; classes: string[]; canWrite: boolean; unread: number; last: { body: string; at: string; mine: boolean } | null }
export type TeacherList = { timezone: string; teachers: TeacherTalk[] }
export type Message = { id: string; name: string; body: string; at: string; mine: boolean }
export type Conversation = { timezone: string; teacher: { id: string; name: string; classes: string[] }; canWrite: boolean; messages: Message[] }
