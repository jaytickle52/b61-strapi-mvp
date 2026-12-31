import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { addToCalendar } from '@/lib/calendar'
import { gradeList } from '@/lib/follow'
import { useSchool, useSchoolApi } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { EventDetail } from '@/lib/types'
import { factLines } from '@/lib/when'
import { Fact } from '@/ui/Fact'
import { Html } from '@/ui/Html'
import { Button, OfflineNote, Photo, Type, Waiting } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

export default function Event() {
  const { slug, from } = useLocalSearchParams<{ slug: string; from?: string }>()
  const { config } = useSchool()
  const event = useSchoolApi<EventDetail>(`/events/${encodeURIComponent(slug)}`)
  const e = event.data
  const home = from === 'Home'
  return (
    <Detail back={home ? 'Home' : 'Calendar'} home={home ? '/home' : '/events'} share={e?.url ? { title: e.title, url: e.url } : null}>
      <Waiting on={event} missing="This Event Was Taken Down" />
      {e ? (
        <View style={{ paddingTop: e.photo ? 0 : space.s8, gap: space.s20 }}>
          <OfflineNote from={event} />
          <Photo uri={e.photo?.large} alt={e.photo?.alt} />
          <View style={{ gap: space.s16 }}>
            <Type as="title">{e.title}</Type>
            <View style={{ gap: space.s12 }}>
              <Fact icon="time-outline" lines={factLines(e, config.data?.timezone ?? 'America/New_York')} />
              {e.noSchool ? <Fact icon="school-outline" lines={['No School']} /> : null}
              {e.location ? <Fact icon="location-outline" lines={[e.location]} /> : null}
              {e.grades.length ? <Fact icon="people-outline" lines={[`For ${gradeList(e.grades)}`]} /> : null}
            </View>
          </View>
          <Button main icon="calendar-outline" label="Add to My Calendar" onPress={() => addToCalendar(e)} style={{ marginVertical: space.s4 }} />
          {e.html ? <Html html={e.html} /> : e.summary ? <Type>{e.summary}</Type> : null}
        </View>
      ) : null}
    </Detail>
  )
}
