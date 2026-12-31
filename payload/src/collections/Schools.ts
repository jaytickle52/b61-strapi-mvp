import { randomUUID } from 'node:crypto'
import type { CollectionConfig } from 'payload'
import { isAdmin, isB61Admin } from '../access'
import { CODE, newCode, tidyCode } from '../app-api/code'
import { appCodeEndpoint, newAppCodeEndpoint } from '../app-api/endpoints'
import { schoolStarterHook } from '../school/starter'
import { publishAllEndpoint, publishAllField, unpublishedEndpoint } from '../publish/all'
import { reviewCheckEndpoint } from '../review/endpoint'
import { setupEndpoints } from '../setup/endpoints'
import { twoFactorPending } from '../users/two-factor-rules'

/** Banner 61 admins who have finished signing in (two-factor code included). */
const b61Only = ({ req }: { req: any }) => isB61Admin(req.user) && !twoFactorPending(req.user)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/**
 * The schools this app serves. Every page, event, news post, program, staff
 * member, photo and the School settings belong to one school. A visitor's
 * school is picked by the web address they came in on (Domains).
 * Only Banner 61 admins add or remove schools.
 */
export const Schools: CollectionConfig = {
  slug: 'schools',
  labels: { singular: 'School', plural: 'Schools' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'updatedAt'],
    group: 'Banner 61',
    description: 'Each school is one website. Only Banner 61 admins see this list.',
    hidden: ({ user }) => !isB61Admin(user),
  },
  endpoints: [...setupEndpoints, reviewCheckEndpoint, unpublishedEndpoint, publishAllEndpoint, appCodeEndpoint, newAppCodeEndpoint],
  hooks: {
    // A school with no app code (made while an older version was still running) gets one on its next save.
    beforeChange: [({ data, originalDoc }) => (data.appCode || originalDoc?.appCode ? data : { ...data, appCode: newCode() })],
    afterChange: [schoolStarterHook],
  },
  access: {
    create: isAdmin,
    delete: isAdmin,
    update: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    publishAllField,
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Short name used in links, e.g. cedar-ridge.' },
      validate: (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]+$/.test(v)) || 'Lowercase letters, numbers and dashes only.',
    },
    {
      name: 'domains',
      type: 'array',
      labels: { singular: 'Domain', plural: 'Domains' },
      admin: { description: 'Web addresses that show this school, e.g. cedarridge.org. No https://. The first is the main address; the others (like www.cedarridge.org) redirect to it.' },
      fields: [{ name: 'domain', type: 'text', required: true, index: true }],
    },
    {
      name: 'inApp',
      label: 'Turn on the school app',
      type: 'checkbox',
      defaultValue: false,
      access: { read: b61Only, update: b61Only },
      admin: {
        position: 'sidebar',
        description: 'Families who have this school\u2019s app code can open it in the Banner 61 app. Leave off until the school is ready.',
      },
    },
    {
      // What families type into the app. Changed with the button in School settings > Parents.
      name: 'appCode',
      label: 'School app code',
      type: 'text',
      unique: true,
      index: true,
      defaultValue: () => newCode(),
      access: { read: b61Only, create: () => false, update: () => false },
      hooks: {
        beforeValidate: [({ value, originalDoc }) => (!value && !originalDoc?.appCode ? newCode() : tidyCode(value ?? originalDoc?.appCode))],
        beforeDuplicate: [() => newCode()],
      },
      validate: (v: unknown) => (typeof v === 'string' && CODE.test(v)) || 'Not an app code.',
      admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.inApp), description: 'Schools see it, and can change it, in School settings > Parents.' },
    },
    {
      // The one ID every Banner 61 product knows this school by (Jay, 28 Dec 2026).
      // It is the school's own id in Banner Connect (schools.id there).
      name: 'sharedId',
      label: 'Shared school ID',
      type: 'text',
      unique: true,
      index: true,
      defaultValue: () => randomUUID(),
      access: { read: b61Only, update: b61Only },
      hooks: {
        beforeValidate: [
          ({ value, originalDoc }) => {
            // A school with none yet (made while an older version was still running) gets one on its next save.
            if (!value && !originalDoc?.sharedId) return randomUUID()
            return typeof value === 'string' ? value.trim().toLowerCase() : value
          },
        ],
        beforeDuplicate: [() => randomUUID()],
      },
      validate: (v: unknown) => (typeof v === 'string' && UUID.test(v)) || 'Paste the full ID, like 3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b.',
      admin: {
        position: 'sidebar',
        description: 'Links this school to its Banner Connect account. Already on Banner Connect? Replace this with the ID on its Website forms page. If not, its Banner Connect account gets this ID when it is created.',
      },
    },
    {
      // Schoolbox setup in Base Camp (src/setup). Banner 61 only.
      name: 'setupStage',
      label: 'Schoolbox setup',
      type: 'select',
      options: [
        { label: 'Setup (school is answering and choosing)', value: 'setup' },
        { label: 'Review (sent to Banner 61)', value: 'review' },
        { label: 'Live (handed over; pages edited directly)', value: 'live' },
      ],
      access: { read: b61Only, update: b61Only },
      admin: {
        position: 'sidebar',
        description: 'Only for Schoolbox schools. During Setup and Review, Base Camp builds the pages from the school\u2019s answers. At Live that stops and the pages are edited like any other site.',
      },
    },
    {
      name: 'setupSpots',
      label: 'Setup answers (spots)',
      type: 'json',
      access: { read: b61Only, update: b61Only },
      admin: {
        condition: (data) => Boolean(data?.setupStage),
        description: 'The words and photo picks Base Camp saves for each spot on the Schoolbox pages. Edited in Base Camp, not here.',
        readOnly: true,
      },
    },
    {
      // The school's review: finish date, its Your site link and which pages it has ticked (src/review/state.ts).
      name: 'review',
      type: 'json',
      access: { read: b61Only, create: () => false, update: () => false },
      admin: { hidden: true },
    },
  ],
}
