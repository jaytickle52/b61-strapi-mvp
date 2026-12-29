import { useMemo, useState } from 'react'
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { addMonths, byMonth, dayNumber, longDay, monthOf, monthTitle, monthWeeks, notOver, onDay, today } from '@/lib/days'
import { subscribeUrl } from '@/lib/links'
import { open } from '@/lib/open'
import { useSchool, useSchoolApi } from '@/lib/school'
import type { SchoolEvent } from '@/lib/types'
import { EventRow } from '@/ui/EventRow'
import { Button, Chips, Empty, GAP, Icon, OfflineNote, styles, Type, waiting } from '@/ui/kit'

export default function Events() {
  const { config } = useSchool()
  const [view, setView] = useState('list')
  const now = today(config.data?.timezone ?? 'America/New_York')
  return (
    <View style={styles.fill}>
      <View style={s.switch}>
        <Chips label="View" value={view} onChange={setView} choices={[{ value: 'list', label: 'Upcoming' }, { value: 'month', label: 'Month' }]} />
      </View>
      {view === 'list' ? <Upcoming now={now} /> : <Month now={now} />}
    </View>
  )
}

function usePull(refresh: () => Promise<void>) {
  const [pulling, setPulling] = useState(false)
  return (
    <RefreshControl
      refreshing={pulling}
      onRefresh={async () => {
        setPulling(true)
        await refresh()
        setPulling(false)
      }}
    />
  )
}

function Upcoming({ now }: { now: string }) {
  const { config } = useSchool()
  const events = useSchoolApi<{ events: SchoolEvent[] }>('/events')
  const pull = usePull(events.refresh)
  const groups = useMemo(() => byMonth(notOver(events.data?.events ?? [], now), now), [events.data, now])
  const feed = config.data?.calendarFeed
  return (
    <ScrollView refreshControl={pull} contentContainerStyle={s.scroll}>
      <OfflineNote from={events} />
      {waiting(events) ??
        (groups.length === 0 ? (
          <Empty title="Nothing on the calendar yet" />
        ) : (
          groups.map((g) => (
            <View key={g.month} style={s.group}>
              <Type size="heading">{monthTitle(g.month)}</Type>
              {g.events.map((e, i) => <EventRow key={e.slug} event={e} last={i === g.events.length - 1} />)}
            </View>
          ))
        ))}
      {feed ? (
        <View style={s.follow}>
          <Button quiet icon="calendar-outline" label="Add all events to my calendar" onPress={() => open(subscribeUrl(feed, Platform.OS))} />
          <Type size="small" muted style={styles.center}>New and changed events show up there by themselves.</Type>
        </View>
      ) : null}
    </ScrollView>
  )
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function Month({ now }: { now: string }) {
  const { colors } = useSchool()
  const [month, setMonth] = useState(monthOf(now))
  const [picked, setPicked] = useState<string | null>(null)
  const found = useSchoolApi<{ events: SchoolEvent[] }>(`/events?month=${month}`)
  const pull = usePull(found.refresh)
  const events = found.data?.events ?? []
  const shown = picked ? onDay(events, picked) : events
  const go = (n: number) => {
    setPicked(null)
    setMonth(addMonths(month, n))
  }
  return (
    <ScrollView refreshControl={pull} contentContainerStyle={s.scroll}>
      <OfflineNote from={found} />
      <View style={s.group}>
        <View style={s.monthBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => go(-1)} style={s.arrow}>
            <Icon name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Type size="heading" accessibilityLiveRegion="polite">{monthTitle(month)}</Type>
          <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => go(1)} style={s.arrow}>
            <Icon name="chevron-forward" size={24} color={colors.text} />
          </Pressable>
        </View>
        <View style={s.week} accessible={false}>
          {WEEKDAYS.map((d) => (
            <Type key={d} size="small" muted accessibilityLabel={d} style={s.weekday}>{d[0]}</Type>
          ))}
        </View>
        {monthWeeks(month).map((week, w) => (
          <View key={w} style={s.week}>
            {week.map((day, i) => {
              if (!day) return <View key={i} style={s.cell} />
              const count = onDay(events, day).length
              const on = day === picked
              const ink = on ? colors.onPrimary : colors.text
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${longDay(day)}, ${count === 1 ? '1 event' : `${count} events`}`}
                  onPress={() => setPicked(on ? null : day)}
                  style={[s.cell, s.day, on && { backgroundColor: colors.primary }, day === now && !on && { borderWidth: 1, borderColor: colors.link }]}
                >
                  <Type color={ink} bold={day === now}>{dayNumber(day)}</Type>
                  <View style={[s.dot, { backgroundColor: count ? (on ? colors.onPrimary : colors.link) : 'transparent' }]} />
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>
      <View style={s.group}>
        {picked ? <Type size="heading">{longDay(picked)}</Type> : null}
        {waiting(found) ??
          (shown.length === 0 ? (
            <Empty title={picked ? 'Nothing this day' : 'Nothing this month'} />
          ) : (
            shown.map((e, i) => <EventRow key={e.slug} event={e} last={i === shown.length - 1} />)
          ))}
      </View>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  switch: { paddingVertical: 12 },
  scroll: { paddingBottom: 32 },
  group: { paddingHorizontal: GAP, paddingTop: 12 },
  follow: { padding: GAP, paddingTop: 28, gap: 8 },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingVertical: 6 },
  cell: { flex: 1, minHeight: 48 },
  day: { alignItems: 'center', justifyContent: 'center', borderRadius: 8, gap: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
})
