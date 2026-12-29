import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { dayNumber } from '@/lib/days'
import { useSchool } from '@/lib/school'
import { color, font, space } from '@/lib/tokens'
import type { SchoolEvent } from '@/lib/types'
import { dayLabel, rowDetail } from '@/lib/when'
import { styles, Tap, Type } from './kit'

/** One event in a list. Under a month heading pass `month`, so the row doesn't repeat it. */
export function EventRow({ event: e, first, month, from }: { event: SchoolEvent; first?: boolean; month?: string; from: 'Home' | 'Events' }) {
  const { config } = useSchool()
  const router = useRouter()
  const zone = config.data?.timezone ?? 'America/New_York'
  return (
    <Tap
      first={first}
      accessibilityLabel={[e.title, e.when, e.location].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/event/[slug]', params: { slug: e.slug, from } })}
      style={s.row}
    >
      <View style={s.day}>
        <Type as="caption">{dayLabel(e, month)}</Type>
        <Type style={s.number}>{dayNumber(e.firstDay)}</Type>
      </View>
      <View style={[styles.fill, { gap: 2 }]}>
        <Type as="item">{e.title}</Type>
        <Type as="detail">{rowDetail(e, zone, month)}</Type>
      </View>
    </Tap>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s16, paddingVertical: space.s16 },
  day: { width: 44, alignItems: 'center' },
  number: { fontSize: 20, lineHeight: 26, fontFamily: font.semibold, color: color.ink },
})
