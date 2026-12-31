import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { ymd, zoned } from '../events/time'
import { slugify } from '../lib/slugify'
import { gradesField, hideFromAppField } from '../school/grades'
import { slugField } from 'payload'
import { descriptionEditor, tidyRemovedNodes } from '../b61/kit/editors'

/** A rich-text field with the shorter editor (events, news, staff bios). */
const describedField = (name: string, extra: Record<string, any> = {}) => ({
  name,
  type: 'richText' as const,
  editor: descriptionEditor(),
  ...extra,
  admin: { description: 'Use + or / for a Checklist, Emphasis line, Quote, Callout or Button.', ...(extra.admin ?? {}) },
  // Older content may hold a Heading 1, block quote or relationship card, which this editor can't open.
  hooks: { afterRead: [({ value }: any) => tidyRemovedNodes(value)], beforeChange: [({ value }: any) => tidyRemovedNodes(value)] },
})
import { contentAccess, guardPublishing, pagesRead, publicAudienceOrSignedIn, publishedOrSignedIn } from '../access'
import { sectionBlocks } from '../blocks'
import { refuseDeleteWhenUsed, usageEndpoint, usageField } from '../usage/fields'
import { fromTemplateEndpoint, listTemplatesEndpoint } from '../templates/endpoint'

// Every editable item saves drafts as you type (autosave), so the live preview
// beside the form updates within a moment without clicking Save.
// History keeps the newest 25 versions per item, which keeps the database small.
const drafts = {
  drafts: { autosave: { interval: 400 }, schedulePublish: true },
  maxPerDoc: 25,
}

// Where an item appears on the website. The preview runs on the same site as
// the admin, so these are plain relative paths.
// The school travels with the link, so the preview shows the right school.
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id?: unknown }).id : v)
export const previewUrl = (path: string, school?: unknown) =>
  `/next/preview?path=${encodeURIComponent(path)}${school ? `&school=${encodeURIComponent(String(idOf(school)))}` : ''}`

const livePreview = (pathFor: (data: Record<string, unknown>) => string) => ({
  url: ({ data }: { data: Record<string, unknown> }) => previewUrl(pathFor(data ?? {}), data?.school),
  breakpoints: [
    { label: 'Phone', name: 'phone', width: 390, height: 844 },
    { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
    { label: 'Desktop', name: 'desktop', width: 1280, height: 800 },
  ],
})

// Contributors save drafts; Editors and School Admins publish and delete (src/access.ts).
const writeAccess = contentAccess
// A fresh object for each collection: Payload adds its own hooks to these
// lists (drag ordering does), and a shared list would leak them across
// collections.
const publishGuard = () => ({ beforeChange: [guardPublishing] })

const audience = {
  name: 'audience',
  type: 'select' as const,
  required: true,
  defaultValue: 'public',
  options: [
    { label: 'Everyone (website, app and family calendar)', value: 'public' },
    { label: 'Parents only (family calendar and school app)', value: 'parents' },
  ],
  admin: { position: 'sidebar' as const },
}

/** A packet stays out of Google, the site search, the sitemap and llms.txt: all of them follow this one setting. */
const packetsHidden: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data.isPacket ?? originalDoc?.isPacket) data.meta = { ...(originalDoc?.meta ?? {}), ...(data.meta ?? {}), noindex: true }
  return data
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    group: 'Website',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    livePreview: livePreview((d) => (d.slug === 'home' || !d.slug ? '/' : `/${d.slug}`)),
    preview: (doc) => previewUrl(doc.slug === 'home' ? '/' : `/${doc.slug}`, doc.school),
    components: { beforeListTable: ['@/templates/NewFromTemplate#NewFromTemplate'] },
  },
  access: { read: pagesRead, ...writeAccess },
  versions: drafts,
  indexes: [{ fields: ['school', 'slug'], unique: true }],
  fields: [
    // For a school in Review: back, "This page looks good" and how to edit (src/review).
    { name: 'reviewBar', type: 'ui', admin: { disableListColumn: true, components: { Field: '@/review/PageBar#PageBar' } } },
    { name: 'title', type: 'text', required: true },
    slugField({ disableUnique: true }),
    // Which Element library version built this page (demo only; see b61/library.ts).
    { name: 'libraryVersion', type: 'number', admin: { hidden: true } },
    { name: 'headingCheck', type: 'ui', admin: { components: { Field: '@/b61/kit/admin/HeadingCheck#HeadingCheck' } } },
    {
      name: 'sections',
      type: 'blocks',
      blocks: sectionBlocks,
      admin: { initCollapsed: true, description: 'Add, reorder and remove sections. Open one to edit it; changes show in the live preview as you type.' },
    },
    // A program is a page tagged as one (Jay, 19 Nov 2026): it lives at
    // /elementary like any page, and program cards and lists pick it up.
    {
      name: 'isProgram',
      label: 'This page is a program',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'e.g. Elementary, Middle School, Preschool. Program cards and lists show it.' },
    },
    {
      name: 'program',
      label: 'Program card',
      type: 'group',
      admin: { position: 'sidebar', condition: (data) => Boolean(data?.isProgram) },
      fields: [
        { name: 'grades', type: 'text', admin: { description: 'e.g. K–5' } },
        { name: 'summary', type: 'textarea', maxLength: 240, admin: { description: 'One or two sentences for program cards.' } },
        { name: 'image', label: 'Card photo', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, admin: { description: 'Leave empty to use the first photo on the page.' } },
        { name: 'order', label: 'Order in program lists', type: 'number', defaultValue: 10, admin: { description: 'Lower numbers come first (e.g. Preschool 10, Elementary 20).' } },
      ],
    },
    // A page that replaces a designed PDF (src/packets).
    {
      name: 'isPacket',
      label: 'This page is a packet',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Reads like a booklet: a cover, chapters and no site menu. Hidden from Google and the site search; anyone with the link can open it. Each section with an eyebrow starts a chapter.',
      },
    },
    usageField('pages'),
  ],
  // Menus, buttons and text links point at pages; don't let one vanish under them.
  hooks: { beforeChange: [guardPublishing, packetsHidden], beforeDelete: [refuseDeleteWhenUsed('pages')] },
  endpoints: [usageEndpoint('pages'), listTemplatesEndpoint, fromTemplateEndpoint],
}

/**
 * All-day events start (and end) at midnight at the school, whatever time the
 * date picker happened to hold, so they land on the right day everywhere.
 * "Ends" is the last day; a one-day event has none.
 */
const allDayToMidnight: CollectionBeforeChangeHook = ({ data }) => {
  if (!data?.allDay || !data.startsAt) return data
  const first = ymd(data.startsAt)
  data.startsAt = zoned(first).toISOString()
  if (data.endsAt) {
    const last = ymd(data.endsAt)
    data.endsAt = last > first ? zoned(last).toISOString() : null
  }
  return data
}

export const Events: CollectionConfig = {
  slug: 'events',
  admin: {
    group: 'News & events',
    useAsTitle: 'title',
    defaultColumns: ['title', 'startsAt', 'audience', 'importedFrom', '_status'],
    description: 'Enter an event once: it shows on the website, the calendar, the subscribe feed and the family calendar.',
    livePreview: livePreview((d) => (d.audience === 'parents' ? '/parents/calendar' : `/events/${d.slug ?? ''}`)),
  },
  access: { read: publicAudienceOrSignedIn, ...writeAccess },
  versions: drafts,
  hooks: { beforeChange: [guardPublishing, allDayToMidnight] },
  indexes: [{ fields: ['school', 'slug'], unique: true }],
  defaultSort: 'startsAt',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ disableUnique: true }),
    {
      name: 'allDay',
      label: 'All day',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'No start time: a holiday, a break, a whole-day trip. Spanning several days? Set the last day in "Ends".' },
    },
    {
      name: 'noSchool',
      label: 'No school',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Students are off: a holiday, a break, a teacher work day. The school app marks it No School.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startsAt',
          label: 'Starts',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayAndTime' }, width: '50%' },
        },
        {
          name: 'endsAt',
          label: 'Ends',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayAndTime' }, width: '50%' },
          validate: (v: unknown, { siblingData }: { siblingData: any }) =>
            !v || !siblingData?.startsAt || new Date(v as string) >= new Date(siblingData.startsAt) || 'Must be after the start.',
        },
      ],
    },
    { name: 'location', type: 'text' },
    audience,
    hideFromAppField,
    gradesField('Leave empty for the whole school. In the school app, parents who picked other grades won\u2019t see it. The website shows it to everyone.'),
    // Filled in by "Calendar feeds" for events copied from another calendar.
    {
      name: 'importedFrom',
      type: 'relationship',
      relationTo: 'calendar-feeds',
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) => Boolean(data?.importedFrom),
        description: 'Copied from this calendar feed. Change it in the original calendar: edits here are replaced at the next import.',
      },
    },
    { name: 'importUid', type: 'text', index: true, admin: { hidden: true } },
    { name: 'importHash', type: 'text', admin: { hidden: true } },
    { name: 'summary', type: 'textarea', maxLength: 200, admin: { description: 'Short version for cards, the app and the family calendar' } },
    describedField('description'),
    { name: 'image', type: 'upload', relationTo: 'media' },
  ],
}

export const News: CollectionConfig = {
  slug: 'news',
  labels: { singular: 'News post', plural: 'News' },
  admin: {
    group: 'News & events',
    components: { beforeListTable: ['@/admin/CategoryLinks#ManageCategories'] },
    useAsTitle: 'title',
    defaultColumns: ['title', 'date', 'categories', 'audience', '_status'],
    livePreview: livePreview((d) => (d.audience === 'parents' ? '/parents/calendar' : `/news/${d.slug ?? ''}`)),
  },
  access: { read: publicAudienceOrSignedIn, ...writeAccess },
  versions: drafts,
  hooks: publishGuard(),
  indexes: [{ fields: ['school', 'slug'], unique: true }],
  defaultSort: '-date',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField({ disableUnique: true }),
    { name: 'date', type: 'date', required: true, admin: { position: 'sidebar' } },
    audience,
    hideFromAppField,
    gradesField('Leave empty for the whole school. In the school app, parents who picked other grades won\u2019t see it. The website shows it to everyone.'),
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'news-categories',
      hasMany: true,
      admin: { position: 'sidebar', description: 'Visitors can filter the News page by these. Use + to add a new category; reorder them from "Manage categories" above the News list.' },
    },
    { name: 'summary', type: 'textarea', maxLength: 200 },
    describedField('body'),
    { name: 'image', type: 'upload', relationTo: 'media' },
  ],
}

export const Staff: CollectionConfig = {
  slug: 'staff',
  labels: { singular: 'Staff member', plural: 'Staff' },
  admin: {
    group: 'People',
    useAsTitle: 'name',
    defaultColumns: ['name', 'role', 'department'],
    description: 'Drag the handle at the start of each row to change the order on the website.',
    livePreview: livePreview((d) => (d.name ? `/staff/${slugify(String(d.name))}` : '/staff')),
  },
  access: { read: publishedOrSignedIn, ...writeAccess },
  versions: drafts,
  hooks: publishGuard(),
  // Drag the rows in the list to set the order people appear on the site.
  orderable: true,
  defaultSort: '_order',
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'role', type: 'text', required: true },
    { name: 'department', type: 'text', admin: { description: 'Visitors can filter the staff page by this, e.g. Administration or Elementary. Spell it the same way for everyone in the group.' } },
    { name: 'email', type: 'email' },
    { name: 'phone', type: 'text', maxLength: 40, admin: { description: 'A school number families may call, e.g. (864) 555-0100 ext. 12. For the school app; not on the website yet. Published staff details are public, so no personal numbers.' } },
    describedField('bio', { admin: { description: 'Shown on the person\'s own page; staff cards show the first sentence or two. Use + or / for a Quote, Emphasis line or Callout; headings for parts of a longer bio.' } }),
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { ...gradesField('For teachers: puts them under My Teachers in the school app for parents with a child in these grades. Leave empty for everyone else.'), label: 'Grades they teach' },
  ],
}
