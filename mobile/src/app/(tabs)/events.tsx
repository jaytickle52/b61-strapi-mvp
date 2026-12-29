import { useMemo, useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { addDays, addMonths, byMonth, dayNumber, longDay, monthMarks, monthOf, monthTitle, monthWeeks, notOver, onDay, today } from '@/lib/days'
import { subscribeUrl } from '@/lib/links'
import { open } from '@/lib/open'
import { useGradeApi, useSchool } from '@/lib/school'
import { color, radius, space } from '@/lib/tokens'
import type { SchoolEvent } from '@/lib/types'
import { EventRow } from '@/ui/EventRow'
import { Button, Empty, IconButton, OfflineNote, styles, Switcher, Type, usePull, Waiting } from '@/ui/kit'
import { ScreenTitle } from '@/ui/Screen'

export default function Events() {
  const { config } = useSchool()
  const insets = useSafeAreaInsets()
  const [view, setView] = useState('list')
  const now = today(config.data?.timezone ?? 'America/New_York')
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle>Events</ScreenTitle>
      <View style={[styles.gutter, { paddingBottom: space.s8 }]}>
        <Switcher label="View" value={view} onChange={setView} choices={[{ value: 'list', label: 'Upcoming' }, { value: 'month', label: 'Month' }]} />
      </View>
      {view === 'list' ? <Upcoming now={now} /> : <Month now={now} />}
    </View>
  )
}

function Upcoming({ now }: { now: string }) {
  const { config } = useSchool()
  const events = useGradeApi<{ events: SchoolEvent[] }>('/events')
  const pull = usePull(events.refresh)
  const groups = useMemo(() => byMonth(notOver(events.data?.events ?? [], now), now), [events.data, now])
  const feed = config.data?.calendarFeed
  return (
    <ScrollView refreshControl={pull} contentContainerStyle={s.scroll}>
      <OfflineNote from={events} style={{ marginTop: space.s8 }} />
      <Waiting on={events} />
      {events.data && groups.length === 0 ? <Empty icon="calendar-outline" title="No Upcoming Events" text="New dates show up here as the school adds them." /> : null}
      {groups.map((g, k) => (
        <View key={g.month} style={{ marginTop: k ? space.s20 : space.s16 }}>
          <Type as="section">{monthTitle(g.month)}</Type>
          {g.events.map((e, i) => <EventRow key={e.slug} event={e} month={g.month} first={i === 0} from="Events" />)}
        </View>
      ))}
      {feed && events.data ? (
        <View style={{ marginTop: space.s32, gap: space.s8 }}>
          <Button icon="calendar-outline" label="Add All Events to My Calendar" onPress={() => open(subscribeUrl(feed, Platform.OS))} />
          <Type as="detail" style={styles.center}>New and changed events show up there by themselves. Parents-only events stay in the app.</Type>
        </View>
      ) : null}
    </ScrollView>
  )
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function Month({ now }: { now: string }) {
  const [month, setMonth] = useState(monthOf(now))
  // Opens on today. In another month nothing is chosen yet, so the whole month is listed.
  const [picked, setPicked] = useState<string | null>(now)
  const found = useGradeApi<{ events: SchoolEvent[] }>(`/events?month=${month}`)
  const pull = usePull(found.refresh)
  const events = found.data?.events ?? []
  const marks = monthMarks(events, month)
  const shown = picked ? onDay(events, picked) : events
  const go = (n: number) => {
    const next = addMonths(month, n)
    setPicked(next === monthOf(now) ? now : null)
    setMonth(next)
  }
  return (
    <ScrollView refreshControl={pull} contentContainerStyle={s.scroll}>
      <OfflineNote from={found} style={{ marginTop: space.s8 }} />
      <View style={s.monthBar}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => go(-1)} />
        <Type as="section" accessibilityLiveRegion="polite" style={[styles.fill, styles.center]}>{monthTitle(month)}</Type>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => go(1)} />
      </View>
      <View style={s.week}>
        {WEEKDAYS.map((d) => (
          <Type key={d} as="caption" maxFontSizeMultiplier={1.2} accessibilityLabel={d} style={s.weekday}>{d.slice(0, 3)}</Type>
        ))}
      </View>
      {monthWeeks(month).map((week, w) => (
        <View key={w} style={[s.week, w > 0 && { marginTop: 2 }]}>
          {week.map((day, i) =>
            day ? (
              <Day
                key={day}
                day={day}
                count={onDay(events, day).length}
                dot={marks.dot.has(day)}
                band={marks.band.has(day)}
                bandStart={i === 0 || (monthOf(addDays(day, -1)) === month && !marks.band.has(addDays(day, -1)))}
                bandEnd={i === 6 || (monthOf(addDays(day, 1)) === month && !marks.band.has(addDays(day, 1)))}
                today={day === now}
                picked={day === picked}
                onPress={() => setPicked(day === picked && monthOf(now) !== month ? null : day)}
              />
            ) : (
              <View key={i} style={styles.fill} />
            ),
          )}
        </View>
      ))}
      <View style={{ marginTop: 24 }}>
        {picked ? <Type as="section">{longDay(picked)}</Type> : null}
        <Waiting on={found} />
        {found.data && shown.length === 0 ? (
          picked ? (
            <Type style={{ marginTop: space.s8 }}>Nothing on this day.</Type>
          ) : (
            <Empty icon="calendar-outline" title="No Events This Month" text="New dates show up here as the school adds them." />
          )
        ) : null}
        {/* Under a chosen day the row shows the month; under the month's name, the weekday. */}
        {shown.map((e, i) => <EventRow key={e.slug} event={e} month={picked ? undefined : month} first={i === 0} from="Events" />)}
      </View>
    </ScrollView>
  )
}

type DayProps = { day: string; count: number; dot: boolean; band: boolean; bandStart: boolean; bandEnd: boolean; today: boolean; picked: boolean; onPress: () => void }

function Day({ day, count, dot, band, bandStart, bandEnd, today: isToday, picked, onPress }: DayProps) {
  const { colors } = useSchool()
  const r = radius.control
  const spoken = [longDay(day), isToday && 'today', count === 0 ? 'no events' : count === 1 ? '1 event' : `${count} events`].filter(Boolean).join(', ')
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: picked }}
      accessibilityLabel={spoken}
      onPress={onPress}
      style={[
        s.day,
        band && { backgroundColor: colors.schoolTint, borderTopLeftRadius: bandStart ? r : 0, borderBottomLeftRadius: bandStart ? r : 0, borderTopRightRadius: bandEnd ? r : 0, borderBottomRightRadius: bandEnd ? r : 0 },
      ]}
    >
      <View style={[s.mark, isToday && { borderWidth: 2, borderColor: colors.school }, picked && { backgroundColor: colors.school }]}>
        <Type as={picked ? 'action' : 'label'} maxFontSizeMultiplier={1.4} style={picked && { color: colors.onSchool }}>{dayNumber(day)}</Type>
        {dot ? <View style={[s.dot, { backgroundColor: picked ? colors.onSchool : colors.school }, isToday && { bottom: 3 }]} /> : null}
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: space.s20, paddingBottom: space.s32 },
  monthBar: { marginTop: space.s8, marginHorizontal: -12, flexDirection: 'row', alignItems: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: 6 },
  day: { flex: 1, height: space.tap },
  mark: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  dot: { position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 3 },
})
