/*
 * What the app receives from the school websites platform. The other side is
 * payload/src/app-api/shape.ts; keep the two in step. Fields are only ever
 * added there, never renamed, because phones keep old versions of the app.
 */
export type SchoolCard = { slug: string; name: string; logo: string | null; icon: string | null; primaryColor: string }
export type LinkItem = { label: string; url: string }

export type SchoolConfig = SchoolCard & {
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
  actions: LinkItem[]
  links: { heading: string | null; links: LinkItem[] }[]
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
export type NewsItem = { slug: string; title: string; date: string | null; summary: string | null; photo: Photo | null; categories: Category[] }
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
}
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
