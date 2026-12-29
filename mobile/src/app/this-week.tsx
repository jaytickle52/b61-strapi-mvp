import { Redirect, useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { currentWeek, longDay, today } from '@/lib/days'
import { gradeList } from '@/lib/follow'
import { open } from '@/lib/open'
import { useGradeApi, useSchool } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { ThisWeek } from '@/lib/types'
import { Html } from '@/ui/Html'
import { Empty, OfflineNote, Row, styles, Type, Waiting } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** The school's weekly message, for the grades picked on this phone: what's needed, what teachers wrote, then each day. */
export default function ThisWeekScreen() {
  const { config, follow } = useSchool()
  const router = useRouter()
  const sent = useGradeApi<{ thisWeek: ThisWeek | null }>('/this-week')
  if (!follow) return <Redirect href="/pick" />
  const week = currentWeek(sent.data?.thisWeek, today(config.data?.timezone ?? 'America/New_York'))
  return (
    <Detail back="Home" home="/home">
      <Waiting on={sent} />
      {sent.data && !week ? <Empty icon="newspaper-outline" title="Nothing for This Week Yet" text="It shows up here when the school sends it." /> : null}
      {week ? (
        <View style={s.page}>
          <View>
            <Type as="title">This Week</Type>
            <Type as="detail">{week.label}</Type>
          </View>
          <OfflineNote from={sent} />

          {week.todos.length > 0 ? (
            <View>
              <Type as="section">Needed from You</Type>
              {week.todos.map((t, i) => {
                const detail = [gradeList(t.grades), `Due ${longDay(t.dueOn)}`].filter(Boolean).join('. ')
                // Slips and sign-ups are answered from the family's own list.
                return t.kind && t.kind !== 'do' ? (
                  <Row key={i} first={i === 0} icon={t.kind === 'sign' ? 'create-outline' : 'people-outline'} label={t.title} detail={detail} onPress={() => router.push('/to-do')} />
                ) : t.url ? (
                  <Row key={i} first={i === 0} icon="checkbox-outline" label={t.title} detail={detail} onPress={() => open(t.url!)} />
                ) : (
                  <View key={i} style={[i > 0 && styles.hairline, s.todo]}>
                    <Type as="label">{t.title}</Type>
                    <Type as="detail">{detail}</Type>
                  </View>
                )
              })}
            </View>
          ) : null}

          {week.parts.map((p, i) => (
            <View key={i} style={s.part}>
              <View>
                <Type as="section">{p.name}</Type>
                <Type as="detail">{p.about || gradeList(p.grades) || 'Whole School'}</Type>
              </View>
              <Html html={p.html} />
            </View>
          ))}

          {week.days.length > 0 ? (
            <View>
              <Type as="section">Day by Day</Type>
              {week.days.map((d, i) => (
                <View key={d.day} style={[i > 0 && styles.hairline, s.day]}>
                  <Type as="item">{longDay(d.day)}</Type>
                  {d.events.map((e, n) => (
                    <Type key={n}>{[e.title, e.time, e.place].filter(Boolean).join(', ')}</Type>
                  ))}
                  {d.lunch ? <Type as="detail">Lunch: {d.lunch}</Type> : null}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Detail>
  )
}

const s = StyleSheet.create({
  page: { paddingTop: space.s8, gap: space.s32 },
  part: { gap: space.s12 },
  todo: { paddingVertical: space.s12, gap: 2 },
  day: { paddingVertical: space.s12, gap: space.s4 },
})
