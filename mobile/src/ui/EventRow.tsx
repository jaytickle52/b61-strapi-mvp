import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { dayNumber } from '@/lib/days'
import { useSchool } from '@/lib/school'
import { color, font, radius, space } from '@/lib/tokens'
import { isClassEvent, type CalendarEvent } from '@/lib/together'
import { dayLabel, factLines, rowDetail } from '@/lib/when'
import { styles, Tap, Type } from './kit'

/** One event in a list. Under a month heading pass `month`, so the row doesn't repeat it. */
export function EventRow({ event: e, first, month, from }: { event: CalendarEvent; first?: boolean; month?: string; from: 'Home' | 'Calendar' }) {
  const { config } = useSchool()
  const router = useRouter()
  const zone = config.data?.timezone ?? 'America/New_York'
  const theirs = isClassEvent(e)
  const off = !theirs && e.noSchool
  return (
    <Tap
      first={first}
      accessibilityLabel={[off && 'No school', e.title, ...(theirs ? [...e.classes, ...factLines(e, zone)] : [e.when]), e.location].filter(Boolean).join(', ')}
      onPress={() => router.push(theirs ? { pathname: '/class-event/[id]', params: { id: e.id, from } } : { pathname: '/event/[slug]', params: { slug: e.slug, from } })}
      style={s.row}
    >
      <View style={s.day}>
        <Type as="caption">{dayLabel(e, month)}</Type>
        <Type style={s.number}>{dayNumber(e.firstDay)}</Type>
      </View>
      <View style={[styles.fill, { gap: 2 }]}>
        {off ? <View style={s.off}><Type as="caption" style={{ color: color.ink }}>No School</Type></View> : null}
        <Type as="item">{e.title}</Type>
        {theirs && e.classes.length ? <Type as="detail">{e.classes.join(', ')}</Type> : null}
        <Type as="detail">{rowDetail(e, zone, month)}</Type>
      </View>
    </Tap>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s16, paddingVertical: space.s16 },
  off: { alignSelf: 'flex-start', paddingHorizontal: space.s8, paddingVertical: 2, borderRadius: radius.full, backgroundColor: color.soft, marginBottom: 2 },
  day: { width: 44, alignItems: 'center' },
  number: { fontSize: 20, lineHeight: 26, fontFamily: font.semibold, color: color.ink },
})
