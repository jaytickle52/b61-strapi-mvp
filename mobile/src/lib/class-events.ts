import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { useFamily } from './family'
import { useGradeApi, useSchool } from './school'
import { forTheirGrades, inMonth, together } from './together'
import type { ClassEvents, SchoolEvent } from './types'

/** What teachers added to this parent's children's classes. Read again each time, never saved on the phone. */
export function useClassEvents() {
  const { call, signedIn } = useFamily()
  const [data, setData] = useState<ClassEvents | null>(null)
  const [trouble, setTrouble] = useState(false)

  useEffect(() => {
    if (signedIn) return
    setData(null)
    setTrouble(false)
  }, [signedIn])

  const refresh = useCallback(async () => {
    if (!signedIn) return
    const a = await call('GET', '/classes/events')
    // The school's side is older than this app, or classes are off there: no class events, and nothing wrong.
    const none = a?.status === 404 || a?.status === 409
    setTrouble(a?.status !== 200 && !none)
    if (a?.status === 200) setData(a.body as ClassEvents)
    else if (none) setData({ grades: [], events: [] })
  }, [call, signedIn])

  useFocusEffect(
    useCallback(() => {
      refresh()
      const sub = AppState.addEventListener('change', (now) => now === 'active' && refresh())
      return () => sub.remove()
    }, [refresh]),
  )
  return { data, trouble, refresh }
}

/** The school's calendar with their class events in it: what's coming up, or one month ("2027-01"). */
export function useCalendar(month?: string) {
  const { config, grades } = useSchool()
  const school = useGradeApi<{ events: SchoolEvent[] }>(month ? `/events?month=${month}` : '/events')
  const classes = useClassEvents()
  const events = useMemo(() => {
    if (!school.data) return null
    const theirs = classes.data?.events ?? []
    // Nothing picked on this phone: go by the grades their children are in.
    return together(forTheirGrades(school.data.events, grades.length ? [] : (classes.data?.grades ?? []), config.data?.grades ?? []), month ? inMonth(theirs, month) : theirs)
  }, [school.data, classes.data, grades, config.data, month])
  const refresh = () => Promise.all([school.refresh(), classes.refresh()]).then(() => {})
  return { events, school, classes, refresh }
}
