import { Redirect, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { addToCalendar } from '@/lib/calendar'
import { useClassEvents } from '@/lib/class-events'
import { useFamily } from '@/lib/family'
import { gradeList } from '@/lib/follow'
import { useSchool } from '@/lib/school'
import { space } from '@/lib/tokens'
import { factLines } from '@/lib/when'
import { Fact } from '@/ui/Fact'
import { Html } from '@/ui/Html'
import { Button, Type, Waiting } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** Something a teacher added to a class's calendar. Only families in the class have it, so there is no Share. */
export default function ClassEventScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>()
  const { config } = useSchool()
  const { ready, signedIn } = useFamily()
  const { data, trouble, refresh } = useClassEvents()
  const e = data?.events.find((x) => x.id === id) ?? null
  const home = from === 'Home'
  if (ready && !signedIn) return <Redirect href="/events" />
  return (
    <Detail back={home ? 'Home' : 'Calendar'} home={home ? '/home' : '/events'}>
      <Waiting on={{ data: e, problem: data ? 'missing' : trouble ? 'offline' : null, refresh }} missing="This Event Was Taken Down" />
      {e ? (
        <View style={{ paddingTop: space.s8, gap: space.s20 }}>
          <View style={{ gap: space.s16 }}>
            <Type as="title">{e.title}</Type>
            <View style={{ gap: space.s12 }}>
              <Fact icon="time-outline" lines={factLines(e, config.data?.timezone ?? 'America/New_York')} />
              {e.location ? <Fact icon="location-outline" lines={[e.location]} /> : null}
              {e.classes.length ? <Fact icon="people-outline" lines={[`For ${gradeList(e.classes)}`]} /> : null}
            </View>
          </View>
          <Button main icon="calendar-outline" label="Add to My Calendar" onPress={() => addToCalendar({ ...e, summary: e.text })} style={{ marginVertical: space.s4 }} />
          {e.html ? <Html html={e.html} /> : null}
        </View>
      ) : null}
    </Detail>
  )
}
