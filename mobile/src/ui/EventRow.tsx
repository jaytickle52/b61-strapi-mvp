import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { dayNumber, monthShort, weekdayShort } from '@/lib/days'
import { useSchool } from '@/lib/school'
import type { SchoolEvent } from '@/lib/types'
import { styles, Type } from './kit'

/** One event in a list: its day at the left, what and where beside it. */
export function EventRow({ event: e, last }: { event: SchoolEvent; last?: boolean }) {
  const { colors } = useSchool()
  const router = useRouter()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[e.title, e.when, e.location].filter(Boolean).join(', ')}
      onPress={() => router.push(`/event/${e.slug}`)}
      style={({ pressed }) => [s.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, pressed && styles.pressed]}
    >
      <View style={s.day}>
        <Type size="small" muted>{weekdayShort(e.firstDay)}</Type>
        <Type size="heading" accessibilityRole="none">{dayNumber(e.firstDay)}</Type>
        <Type size="small" muted>{monthShort(e.firstDay)}</Type>
      </View>
      <View style={styles.fill}>
        <Type size="item">{e.title}</Type>
        <Type size="small" muted>{e.when}</Type>
        {e.location ? <Type size="small" muted>{e.location}</Type> : null}
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 16, paddingVertical: 14, alignItems: 'center' },
  day: { width: 48, alignItems: 'center' },
})
