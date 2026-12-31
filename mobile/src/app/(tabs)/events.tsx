import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { addDays, addMonths, byMonth, dayNumber, longDay, monthMarks, monthOf, monthTitle, monthWeeks, notOver, onDay, today } from '@/lib/days'
import { useCalendar, type useClassEvents } from '@/lib/class-events'
import { useFamily } from '@/lib/family'
import { subscribeUrl } from '@/lib/links'
import { open } from '@/lib/open'
import { useSchool, useSchoolApi } from '@/lib/school'
import { eventKey, isClassEvent } from '@/lib/together'
import { color, radius, space } from '@/lib/tokens'
import type { ClassesOn } from '@/lib/types'
import { EventRow } from '@/ui/EventRow'
import { Button, Empty, IconButton, OfflineNote, Panel, Row, styles, Switcher, TextLink, Type, usePull, Waiting } from '@/ui/kit'
import { ScreenTitle } from '@/ui/Screen'

/** The school's calendar (days off, events) and the children's class events, in one list. */
export default function Calendar() {
  const { config } = useSchool()
  const insets = useSafeAreaInsets()
  const [view, setView] = useState('list')
  const now = today(config.data?.timezone ?? 'America/New_York')
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle>Calendar</ScreenTitle>
      <View style={[styles.gutter, { paddingBottom: space.s8 }]}>
        <Switcher label="View" value={view} onChange={setView} choices={[{ value: 'list', label: 'Upcoming' }, { value: 'month', label: 'Month' }]} />
      </View>
      {view === 'list' ? <Upcoming now={now} /> : <Month now={now} />}
    </View>
  )
}

function Upcoming({ now }: { now: string }) {
  const { config } = useSchool()
  const { events, school, classes, refresh } = useCalendar()
  const pull = usePull(refresh)
  const feed = config.data?.calendarFeed
  const groups = useMemo(() => byMonth(notOver(events ?? [], now), now), [events, now])
  return (
    <ScrollView refreshControl={pull} contentContainerStyle={s.scroll}>
      <OfflineNote from={school} style={{ marginTop: space.s8 }} />
      <ClassNote classes={classes} />
      <Waiting on={school} />
      {events && groups.length === 0 ? <Empty icon="calendar-outline" title="Nothing Coming Up" text="Days off and events show up here as the school adds them." /> : null}
      {groups.map((g, k) => (
        <View key={g.month} style={{ marginTop: k ? space.s20 : space.s16 }}>
          <Type as="section">{monthTitle(g.month)}</Type>
          {g.events.map((e, i) => <EventRow key={eventKey(e)} event={e} month={g.month} first={i === 0} from="Calendar" />)}
        </View>
      ))}
      {feed && events ? (
        <View style={{ marginTop: space.s32, gap: space.s8 }}>
          <Button icon="calendar-outline" label="Add School Events to My Calendar" onPress={() => open(subscribeUrl(feed, Platform.OS))} />
          <Type as="detail" style={styles.center}>New and changed events show up there by themselves. To add a class event, open it here first.</Type>
        </View>
      ) : null}
    </ScrollView>
  )
}

/** Class events are missing from the list, and why. */
function ClassNote({ classes }: { classes: ReturnType<typeof useClassEvents> }) {
  const { ready, signedIn } = useFamily()
  const on = useSchoolApi<ClassesOn>('/classes').data?.on
  const router = useRouter()
  if (ready && !signedIn && on)
    return (
      <View style={{ marginTop: space.s8 }}>
        <Row first icon="people-outline" label="Add Your Children’s Class Events" detail="Sign in to see parties, field trips and more" onPress={() => router.navigate('/classes')} />
        <View style={styles.hairline} />
      </View>
    )
  if (!classes.trouble) return null
  return (
    <View style={{ marginTop: space.s8 }}>
      <Panel quiet icon="cloud-offline-outline">
        <Type as="item">{classes.data ? 'Class Events May Be Out of Date' : 'Couldn’t Load Class Events'}</Type>
        <TextLink label="Try Again" onPress={classes.refresh} />
      </Panel>
    </View>
  )
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function Month({ now }: { now: string }) {
  const [month, setMonth] = useState(monthOf(now))
  // Opens on today. In another month nothing is chosen yet, so the whole month is listed.
  const [picked, setPicked] = useState<string | null>(now)
  const { events: found, school, classes, refresh } = useCalendar(month)
  const pull = usePull(refresh)
  const events = found ?? []
  const marks = monthMarks(events, month)
  const shown = picked ? onDay(events, picked) : events
  const go = (n: number) => {
    const next = addMonths(month, n)
    setPicked(next === monthOf(now) ? now : null)
    setMonth(next)
  }
  return (
    <ScrollView refreshControl={pull} contentContainerStyle={s.scroll}>
      <OfflineNote from={school} style={{ marginTop: space.s8 }} />
      <ClassNote classes={classes} />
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
                off={onDay(events, day).some((e) => !isClassEvent(e) && e.noSchool)}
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
        <Waiting on={school} />
        {found && shown.length === 0 ? (
          picked ? (
            <Type style={{ marginTop: space.s8 }}>Nothing on this day.</Type>
          ) : (
            <Empty icon="calendar-outline" title="Nothing This Month" text="Days off and events show up here as the school adds them." />
          )
        ) : null}
        {/* Under a chosen day the row shows the month; under the month's name, the weekday. */}
        {shown.map((e, i) => <EventRow key={eventKey(e)} event={e} month={picked ? undefined : month} first={i === 0} from="Calendar" />)}
      </View>
    </ScrollView>
  )
}

type DayProps = { day: string; count: number; /** School is out. */ off: boolean; dot: boolean; band: boolean; bandStart: boolean; bandEnd: boolean; today: boolean; picked: boolean; onPress: () => void }

function Day({ day, count, off, dot, band, bandStart, bandEnd, today: isToday, picked, onPress }: DayProps) {
  const { colors } = useSchool()
  const r = radius.control
  const spoken = [longDay(day), isToday && 'today', off && 'no school', count === 0 ? 'no events' : count === 1 ? '1 event' : `${count} events`].filter(Boolean).join(', ')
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
