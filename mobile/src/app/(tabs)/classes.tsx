import { useRouter } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useClasses } from '@/lib/classes'
import { today } from '@/lib/days'
import { useFamily } from '@/lib/family'
import { open } from '@/lib/open'
import { byLine, dueNext } from '@/lib/posts'
import { useSchoolApi } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { ClassesOn } from '@/lib/types'
import { ClassPostView } from '@/ui/ClassPost'
import { Button, Empty, Filters, Panel, Row, styles, Switcher, TextLink, Type, usePull } from '@/ui/kit'
import { ScreenTitle } from '@/ui/Screen'
import { SignIn } from '@/ui/SignIn'

/** Photos, news and homework from this parent's children's teachers. Teachers post on the web, from their own page. */
export default function ClassesScreen() {
  const insets = useSafeAreaInsets()
  const { ready, signedIn } = useFamily()
  const { data: school } = useSchoolApi<ClassesOn>('/classes')
  const classes = useClasses()
  const pull = usePull(classes.refresh)
  return (
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === 'android'} style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle>Classes</ScreenTitle>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" refreshControl={signedIn ? pull : undefined} contentContainerStyle={{ paddingBottom: space.s32 }}>
        {!ready ? null : signedIn ? (
          <Feed classes={classes} />
        ) : (
          <View style={[styles.gutter, { gap: space.s20 }]}>
            <SignIn intro="See photos, news and homework from your children’s teachers, and write to them." />
            {school?.teach ? (
              <View style={s.teachers}>
                <Row first icon="school-outline" label="For Teachers" detail="Post to your class" onPress={() => open(school.teach!)} />
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Feed({ classes }: { classes: ReturnType<typeof useClasses> }) {
  const { feed, trouble, refresh, older } = classes
  const [picked, setPicked] = useState('')
  const [loading, setLoading] = useState(false)
  const [missed, setMissed] = useState(false)
  const children = feed?.children ?? []
  const child = children.find((c) => c.id === picked) ?? children[0]
  const posts = feed?.posts.filter((p) => child?.classes.includes(p.classId)) ?? []
  const router = useRouter()
  const homework = feed?.homework?.filter((h) => child?.classes.includes(h.classId)) ?? []
  const unread = feed?.messages?.unread ?? 0
  const due = feed ? dueNext(homework, today(feed.timezone)) : null
  const choosing = { label: 'Which child', value: child?.id ?? '', onChange: setPicked }

  const more = async () => {
    if (loading) return
    setLoading(true)
    setMissed(!(await older()))
    setLoading(false)
  }

  return (
    <View style={{ gap: space.s20 }}>
      {feed?.messages?.on ? (
        <View style={styles.gutter}>
          <Row first icon={unread ? 'chatbubbles' : 'chatbubbles-outline'} label="Messages" detail={unread ? `${unread} new` : 'Write to a teacher'} onPress={() => router.push('/messages')} />
        </View>
      ) : null}
      {children.length === 2 ? (
        <View style={styles.gutter}>
          <Switcher {...choosing} choices={children.map((c) => ({ value: c.id, label: c.firstName }))} />
        </View>
      ) : children.length > 2 ? (
        <Filters {...choosing} choices={children.map((c) => ({ value: c.id, label: c.firstName }))} />
      ) : null}
      {child && due ? (
        <View style={styles.gutter}>
          <Row first icon="book-outline" label="Homework" detail={due} onPress={() => router.push({ pathname: '/homework', params: { child: child.id } })} />
        </View>
      ) : null}
      <View style={[styles.gutter, { gap: space.s32 }]}>
        {trouble ? (
          <Panel quiet icon="cloud-offline-outline">
            <Type as="item">{trouble === 'off' ? 'Not Available Right Now' : 'Couldn’t Load the Latest'}</Type>
            <Type>{trouble === 'off' ? 'Ask the school office about it.' : 'Check your signal or Wi-Fi.'}</Type>
            <TextLink label="Try Again" onPress={refresh} />
          </Panel>
        ) : !feed ? (
          <Type as="detail">Loading…</Type>
        ) : null}
        {feed && !posts.length && !feed.more ? (
          child?.classes.length ? (
            <Empty icon="images-outline" title="No Posts Yet" text={`Photos and news from ${child.firstName}’s teachers show up here.`} />
          ) : (
            <Empty icon="images-outline" title="No Classes Yet" text={child ? `${child.firstName} isn’t in a class here yet. Ask the school office if that looks wrong.` : 'Your children’s classes show up here once the school adds them.'} />
          )
        ) : null}
        {feed ? posts.map((p) => <ClassPostView key={p.id} post={p} by={byLine(p, feed, child)} timezone={feed.timezone} classes={classes} />) : null}
        {feed?.more ? (
          <View style={{ gap: space.s8 }}>
            <Button label={loading ? 'One Moment…' : 'Older Posts'} disabled={loading} onPress={more} />
            {missed ? <Type as="detail" style={styles.center}>Couldn’t load more. Check your signal or Wi-Fi.</Type> : null}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const s = StyleSheet.create({ teachers: { marginTop: space.s12 } })
