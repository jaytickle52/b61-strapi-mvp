import { useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { load } from '@/lib/api'
import { currentWeek, listDate, notOver, today } from '@/lib/days'
import { squareMark } from '@/lib/links'
import { open } from '@/lib/open'
import { useCalendar } from '@/lib/class-events'
import { useFamily } from '@/lib/family'
import { withGrades } from '@/lib/follow'
import { toDoCount } from '@/lib/session'
import { useGradeApi, useSchool } from '@/lib/school'
import { color, radius, space } from '@/lib/tokens'
import { eventKey } from '@/lib/together'
import type { Announcement, NewsItem, NewsPage, ThisWeek } from '@/lib/types'
import { EventRow } from '@/ui/EventRow'
import { Button, Empty, Filters, OfflineNote, Panel, Photo, Row, styles, Tap, TextLink, Type, usePull, Waiting } from '@/ui/kit'

/** In this order: school name, urgent alert, notice, This Week, the family's To Do, two quick links, Coming Up, News. */
export default function Home() {
  const { config, follow, grades } = useSchool()
  const code = follow!.code
  const school = config.data!
  const family = useFamily()
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const [category, setCategory] = useState('')
  const filter = category ? `?category=${encodeURIComponent(category)}` : ''
  const notices = useGradeApi<{ announcements: Announcement[] }>('/announcements')
  const calendar = useCalendar()
  const week = useGradeApi<{ thisWeek: ThisWeek | null }>('/this-week')
  const news = useGradeApi<NewsPage>(`/news${filter}`)

  // Later pages, for "Show older news". Page 1 changing starts them over.
  const [older, setOlder] = useState<{ news: NewsItem[]; page: number }>({ news: [], page: 1 })
  const [more, setMore] = useState<'idle' | 'loading' | 'failed'>('idle')
  useEffect(() => {
    setOlder({ news: [], page: 1 })
    setMore('idle')
  }, [filter, code, news.data])

  const pull = usePull(() => Promise.all([config.refresh(), notices.refresh(), calendar.refresh(), week.refresh(), family.refresh(), news.refresh()]), insets.top)
  const showOlder = useCallback(async () => {
    setMore('loading')
    try {
      const next = older.page + 1
      const found = await load<NewsPage>(withGrades(`/news?page=${next}${category ? `&category=${encodeURIComponent(category)}` : ''}`, grades), code)
      setOlder((o) => (o.page === next - 1 ? { news: [...o.news, ...found.news], page: next } : o))
      setMore('idle')
    } catch {
      setMore('failed')
    }
  }, [older.page, code, category, grades])

  // A post added between pages can push one onto the next page twice.
  const posts = [...(news.data?.news ?? []), ...older.news].filter((n, i, all) => all.findIndex((x) => x.slug === n.slug) === i)
  // Kept while another category loads, so the chips don't vanish.
  const [categories, setCategories] = useState<NewsPage['categories']>([])
  useEffect(() => {
    if (news.data) setCategories(news.data.categories)
  }, [news.data])
  // The chosen category was removed on the website.
  useEffect(() => {
    if (category && news.problem === 'missing') setCategory('')
  }, [category, news.problem])

  const now = today(school.timezone)
  // The phone's saved copy can be days old: leave out what has since ended.
  const showing = (notices.data?.announcements ?? []).filter((a) => !a.endsAt || new Date(a.endsAt).getTime() > Date.now())
  // One urgent alert and one notice at most, so an alert is never one of many.
  const urgent = showing.find((a) => a.style === 'urgent')
  const notice = showing.find((a) => a.style !== 'urgent')
  const thisWeek = currentWeek(week.data?.thisWeek, now)
  const next = notOver(calendar.events ?? [], now).slice(0, 3)
  // The school's first two family links, e.g. Pay Tuition and Lunch Menu. All of them are on More.
  const quick = school.families.flatMap((g) => g.links).slice(0, 2)
  const mark = squareMark(school)

  return (
    <ScrollView style={{ backgroundColor: color.white }} contentContainerStyle={{ paddingTop: insets.top, paddingBottom: space.s32 }} refreshControl={pull}>
      <View style={s.head}>
        {mark ? <Photo uri={mark} contain style={s.mark} /> : null}
        <View style={styles.fill}>
          <Type as="section">{school.name}</Type>
          {school.tagline ? <Type as="detail">{school.tagline}</Type> : null}
        </View>
      </View>

      <View style={[styles.gutter, styles.stack]}>
        {urgent ? <Notice a={urgent} /> : null}
        <OfflineNote from={config} />
        {notice ? <Notice a={notice} /> : null}
        {thisWeek || school.toDo ? (
          <View>
            {thisWeek ? (
              // Signed in, the row below counts what this family has left.
              <Row first icon="newspaper-outline" label="This Week" detail={[thisWeek.label, family.signedIn ? '' : needed(thisWeek.todos.length)].filter(Boolean).join('. ')} onPress={() => router.push('/this-week')} />
            ) : null}
            {school.toDo && family.ready ? (
              <Row
                first={!thisWeek}
                icon="checkbox-outline"
                label="Your Family’s To Do"
                detail={!family.signedIn ? 'Sign in for permission slips and sign-ups' : family.data ? toDoCount(family.data.toDo) : null}
                onPress={() => router.push('/to-do')}
              />
            ) : null}
            <View style={styles.hairline} />
          </View>
        ) : null}
        {quick.length > 0 ? (
          <View style={s.pair}>
            {quick.map((a) => (
              <Button key={a.label} label={a.label} onPress={() => open(a.url)} style={styles.fill} />
            ))}
          </View>
        ) : null}
      </View>

      {next.length > 0 ? (
        <View style={[styles.gutter, { marginTop: 28 }]}>
          <Type as="section">Coming Up</Type>
          {next.map((e, i) => <EventRow key={eventKey(e)} event={e} first={i === 0} from="Home" />)}
        </View>
      ) : null}

      <View style={{ marginTop: next.length ? space.s20 : space.s32 }}>
        <Type as="section" style={styles.gutter}>News</Type>
        {categories.length > 0 ? (
          <Filters
            label="Topic"
            value={category}
            onChange={setCategory}
            choices={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
          />
        ) : null}
        <Waiting on={news} />
        {news.data && posts.length === 0 ? <Empty title={category ? 'Nothing on This Topic Yet' : 'No News Yet'} text="Stories show up here as the school adds them." /> : null}
        {posts.length > 0 ? (
          <View style={[styles.gutter, { paddingTop: space.s12 }]}>
            {posts.map((n, i) => <Story key={n.slug} item={n} first={i === 0} now={now} />)}
            {news.data && older.page < news.data.totalPages ? (
              <Button
                disabled={more === 'loading'}
                label={more === 'loading' ? 'Loading\u2026' : more === 'failed' ? 'Couldn\u2019t Load. Try Again' : 'Show Older News'}
                onPress={showOlder}
                style={{ marginTop: space.s12 }}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </ScrollView>
  )
}

const needed = (n: number) => (n === 0 ? '' : n === 1 ? '1 thing needed' : `${n} things needed`)

function Notice({ a }: { a: Announcement }) {
  const urgent = a.style === 'urgent'
  return (
    <Panel urgent={urgent} icon={urgent ? 'warning' : a.style === 'celebrate' ? 'star' : 'megaphone'}>
      <Type as="item">{a.title}</Type>
      {a.message ? <Type style={urgent && { color: color.ink }}>{a.message}</Type> : null}
      {a.button ? <TextLink label={a.button.label} onPress={() => open(a.button!.url)} /> : null}
    </Panel>
  )
}

/** The newest story gets the large photo; the rest a small one at the right. No photo, no gap. */
function Story({ item: n, first, now }: { item: NewsItem; first: boolean; now: string }) {
  const router = useRouter()
  const words = (
    <View style={styles.fill}>
      <Type as="item">{n.title}</Type>
      {n.date ? <Type as="caption">{listDate(n.date, now)}</Type> : null}
    </View>
  )
  const go = () => router.push(`/news/${n.slug}`)
  if (first && n.photo)
    return (
      <Tap first onPress={go} style={s.lead}>
        <Photo uri={n.photo.medium} />
        {words}
      </Tap>
    )
  return (
    <Tap first={first} onPress={go} style={s.story}>
      {words}
      <Photo uri={n.photo?.small} style={s.thumb} />
    </Tap>
  )
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s12, paddingHorizontal: space.s20, paddingTop: space.s12, paddingBottom: space.s20 },
  mark: { width: 48, height: 48, borderRadius: radius.control },
  pair: { flexDirection: 'row', gap: space.s12 },
  lead: { gap: space.s12, paddingBottom: space.s16 },
  story: { flexDirection: 'row', alignItems: 'center', gap: space.s16, paddingVertical: space.s16 },
  thumb: { width: 104, height: 78, borderRadius: radius.control },
})
