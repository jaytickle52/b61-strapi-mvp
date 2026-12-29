import type { CollectionConfig } from 'payload'
import { publishersOnly } from '../access'
import { GRADES } from '../school/grades'

const never = () => false

/**
 * Phones that asked for a school's urgent alerts. No names, no accounts: the
 * address Expo sends to, the school, and the grades picked on the phone.
 * Nobody reads these in the editor; staff only see how many there are.
 */
export const AppDevices: CollectionConfig = {
  slug: 'app-devices',
  admin: { hidden: true },
  access: { read: never, create: never, update: never, delete: never },
  fields: [
    { name: 'token', type: 'text', required: true, unique: true, index: true },
    { name: 'platform', type: 'select', options: ['ios', 'android'] },
    { name: 'grades', type: 'select', hasMany: true, options: GRADES },
    { name: 'lastSeen', type: 'date' },
  ],
}

/** Each alert sent to phones (src/app-api/push.ts), so it goes once and staff can see that it went. */
export const AppAlerts: CollectionConfig = {
  slug: 'app-alerts',
  admin: { hidden: true },
  access: { read: publishersOnly, create: never, update: never, delete: never },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'announcementId', type: 'number', required: true, index: true },
    { name: 'run', type: 'number', required: true },
    { name: 'title', type: 'text' },
    { name: 'until', type: 'date' },
    { name: 'status', type: 'select', required: true, options: ['sending', 'sent', 'failed'] },
    { name: 'phones', type: 'number' },
    { name: 'sent', type: 'number' },
    // Phones not reached yet.
    { name: 'pending', type: 'json', access: { read: never } },
    { name: 'tickets', type: 'json', access: { read: never } },
  ],
}
