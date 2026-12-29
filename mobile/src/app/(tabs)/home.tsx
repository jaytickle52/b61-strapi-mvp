import { useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { load } from '@/lib/api'
import { NOTICE } from '@/lib/color'
import { notOver, plainDate, today } from '@/lib/days'
import { open } from '@/lib/open'
import { useSchool, useSchoolApi } from '@/lib/school'
import type { Announcement, NewsItem, NewsPage, SchoolEvent } from '@/lib/types'
import { EventRow } from '@/ui/EventRow'
import { Button, Chips, Empty, GAP, Icon, OfflineNote, Photo, styles, Type, waiting } from '@/ui/kit'

export default function Home() {
  const { config, colors, slug } = useSchool()
  const school = config.data!
  const insets = useSafeAreaInsets()
  const [category, setCategory] = useState('')
  const filter = category ? `?category=${encodeURIComponent(category)}` : ''
  const notices = useSchoolApi<{ announcements: Announcement[] }>('/announcements')
  const events = useSchoolApi<{ events: SchoolEvent[] }>('/events')
  const news = useSchoolApi<NewsPage>(`/news${filter}`)
  const [pulling, setPulling] = useState(false)

  // Later pages, for "Show older news". Page 1 changing starts them over.
  const [older, setOlder] = useState<{ news: NewsItem[]; page: number }>({ news: [], page: 1 })
  const [more, setMore] = useState<'idle' | 'loading' | 'failed'>('idle')
  useEffect(() => {
    setOlder({ news: [], page: 1 })
    setMore('idle')
  }, [filter, slug, news.data])

  const refresh = async () => {
    setPulling(true)
    await Promise.all([config.refresh(), notices.refresh(), events.refresh(), news.refresh()])
    setPulling(false)
  }
  const showOlder = useCallback(async () => {
    setMore('loading')
    try {
      const next = older.page + 1
      const found = await load<NewsPage>(`/${slug}/news?page=${next}${category ? `&category=${encodeURIComponent(category)}` : ''}`)
      setOlder((o) => (o.page === next - 1 ? { news: [...o.news, ...found.news], page: next } : o))
      setMore('idle')
    } catch {
      setMore('failed')
    }
  }, [older.page, slug, category])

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

  // A logo made for light backgrounds could vanish on the school's color, so only its dark-background version goes here.
  const logo = colors.onPrimary === '#ffffff' ? school.logoOnDark : null
  // The phone's saved copy can be days old: leave out what has since ended.
  const showing = (notices.data?.announcements ?? []).filter((a) => !a.endsAt || new Date(a.endsAt).getTime() > Date.now())
  const next = notOver(events.data?.events ?? [], today(school.timezone)).slice(0, 3)

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} progressViewOffset={insets.top} />}
    >
      <View style={[s.band, { backgroundColor: colors.primary, paddingTop: insets.top + 18 }]}>
        <View style={s.brand}>
          <Photo uri={logo} contain style={s.logo} />
          <Type size="title" color={colors.onPrimary} style={styles.fill}>{school.name}</Type>
        </View>
        {school.tagline ? <Type color={colors.onPrimary}>{school.tagline}</Type> : null}
      </View>

      <OfflineNote from={config} />

      {showing.map((a) => (
        <Notice key={a.id} a={a} />
      ))}

      {school.actions.length > 0 && (
        <View style={s.actions}>
          {school.actions.map((a) => (
            <Button key={a.label} quiet label={a.label} onPress={() => open(a.url)} style={styles.fill} />
          ))}
        </View>
      )}

      {next.length > 0 && (
        <View style={s.section}>
          <Type size="heading">Coming up</Type>
          <View>{next.map((e, i) => <EventRow key={e.slug} event={e} last={i === next.length - 1} />)}</View>
        </View>
      )}

      <View style={s.news}>
        <Type size="heading" style={s.inset}>News</Type>
        {categories.length > 0 && (
          <Chips
            label="News categories"
            value={category}
            onChange={setCategory}
            choices={[{ value: '', label: 'All' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
          />
        )}
        {waiting(news) ??
          (posts.length === 0 ? (
            <Empty title={category ? 'Nothing in this category yet' : 'No news yet'} />
          ) : (
            <View style={s.inset}>
              {posts.map((n, i) => (
                <NewsCard key={n.slug} item={n} lead={i === 0} />
              ))}
              {news.data && older.page < news.data.totalPages && news.data.totalPages > 1 && (
                <Button
                  quiet
                  label={more === 'loading' ? 'Loading…' : more === 'failed' ? "Couldn't load. Try again" : 'Show older news'}
                  onPress={() => more !== 'loading' && showOlder()}
                  style={s.older}
                />
              )}
            </View>
          ))}
      </View>
    </ScrollView>
  )
}

function Notice({ a }: { a: Announcement }) {
  const { colors } = useSchool()
  const urgent = a.style === 'urgent'
  const ink = urgent ? NOTICE.urgent.text : colors.text
  return (
    <View accessibilityRole={urgent ? 'alert' : undefined} style={[s.notice, { backgroundColor: urgent ? NOTICE.urgent.fill : colors.card }]}>
      <Icon name={urgent ? 'warning' : a.style === 'celebrate' ? 'star' : 'megaphone'} size={22} color={urgent ? ink : colors.link} />
      <View style={[styles.fill, { gap: 4 }]}>
        <Type size="item" color={ink}>{a.title}</Type>
        {a.message ? <Type color={ink}>{a.message}</Type> : null}
        {a.button ? (
          <Pressable accessibilityRole="link" onPress={() => open(a.button!.url)} hitSlop={8} style={s.noticeLink}>
            <Type bold color={urgent ? ink : colors.link} style={s.underline}>{a.button.label}</Type>
          </Pressable>
        ) : null}
      </View>
    </View>
  )
}

function NewsCard({ item: n, lead }: { item: NewsItem; lead: boolean }) {
  const { colors } = useSchool()
  const router = useRouter()
  const big = lead && n.photo
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/news/${n.slug}`)}
      style={({ pressed }) => [s.card, { borderColor: colors.line }, !big && s.cardRow, pressed && styles.pressed]}
    >
      {big ? <Photo uri={n.photo!.medium} style={s.leadPhoto} /> : null}
      <View style={[styles.fill, { gap: 4 }]}>
        <Type size={big ? 'heading' : 'item'} accessibilityRole="none">{n.title}</Type>
        {n.summary ? <Type size={big ? 'body' : 'small'} muted numberOfLines={3}>{n.summary}</Type> : null}
        {n.date ? <Type size="small" muted>{plainDate(n.date)}</Type> : null}
      </View>
      {!big && n.photo ? <Photo uri={n.photo.small} style={s.thumb} /> : null}
    </Pressable>
  )
}

const s = StyleSheet.create({
  band: { paddingHorizontal: GAP, paddingBottom: 22, gap: 6 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logo: { height: 56, width: 56 },
  notice: { flexDirection: 'row', gap: 12, paddingHorizontal: GAP, paddingVertical: 16, marginBottom: 1 },
  noticeLink: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline' },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: GAP, paddingTop: GAP },
  section: { paddingHorizontal: GAP, paddingTop: 28, gap: 4 },
  news: { paddingTop: 28, gap: 12 },
  inset: { paddingHorizontal: GAP },
  card: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 16, gap: 12 },
  cardRow: { flexDirection: 'row', gap: 14 },
  leadPhoto: { width: '100%', aspectRatio: 16 / 9, borderRadius: 10 },
  thumb: { width: 84, height: 84, borderRadius: 8 },
  older: { marginTop: 20 },
})
