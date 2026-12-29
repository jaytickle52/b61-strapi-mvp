import { createEventInCalendarAsync } from 'expo-calendar/legacy'
import { Platform } from 'react-native'
import { calendarTimes, googleUrl, type Details } from './links'
import { open } from './open'

/** Opens the phone's own "new event" form, filled in. The app never reads the calendar. */
export async function addToCalendar(e: Details) {
  if (Platform.OS === 'web') return open(googleUrl(e))
  try {
    await createEventInCalendarAsync({
      title: e.title,
      allDay: e.allDay,
      ...calendarTimes(e, Platform.OS),
      ...(e.location ? { location: e.location } : {}),
      ...(e.summary ? { notes: e.summary } : {}),
    })
  } catch {
    await open(googleUrl(e))
  }
}
