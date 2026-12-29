import { useLocalSearchParams } from 'expo-router'
import { ScrollView, StyleSheet, View } from 'react-native'
import { addToCalendar } from '@/lib/calendar'
import { useSchool, useSchoolApi } from '@/lib/school'
import type { EventDetail } from '@/lib/types'
import { Html } from '@/ui/Html'
import { Button, Icon, OfflineNote, Photo, ShareButton, styles, Type, waiting } from '@/ui/kit'

export default function Event() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const { colors } = useSchool()
  const event = useSchoolApi<EventDetail>(`/events/${encodeURIComponent(slug)}`)
  const e = event.data
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <OfflineNote from={event} />
      {!e ? (
        waiting(event, 'This event has been taken down.')
      ) : (
        <>
          <Photo uri={e.photo?.large} alt={e.photo?.alt} style={s.photo} />
          <View style={styles.pad}>
            <Type size="title">{e.title}</Type>
            <View style={{ gap: 8 }}>
              <View style={s.fact}>
                <Icon name="time-outline" size={21} color={colors.link} />
                <Type style={styles.fill}>{e.when}</Type>
              </View>
              {e.location ? (
                <View style={s.fact}>
                  <Icon name="location-outline" size={21} color={colors.link} />
                  <Type style={styles.fill}>{e.location}</Type>
                </View>
              ) : null}
            </View>
            <Button icon="calendar-outline" label="Add to my calendar" onPress={() => addToCalendar(e)} />
            {e.html ? <Html html={e.html} /> : e.summary ? <Type>{e.summary}</Type> : null}
            {e.url ? <ShareButton title={e.title} url={e.url} /> : null}
          </View>
        </>
      )}
    </ScrollView>
  )
}

const s = StyleSheet.create({ photo: { width: '100%', aspectRatio: 16 / 9 }, fact: { flexDirection: 'row', gap: 10 } })
