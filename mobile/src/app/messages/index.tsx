import { Redirect, useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useFamily } from '@/lib/family'
import { useTeacherList } from '@/lib/messages'
import { postedWhen } from '@/lib/posts'
import { useSchool } from '@/lib/school'
import { radius, space } from '@/lib/tokens'
import type { TeacherTalk } from '@/lib/types'
import { Empty, styles, Tap, Type } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** Each of this parent's children's teachers, whoever wrote last first. */
export default function MessagesScreen() {
  const { follow } = useSchool()
  const { ready, signedIn } = useFamily()
  const { data, trouble } = useTeacherList()
  if (!follow) return <Redirect href="/pick" />
  if (ready && !signedIn) return <Redirect href="/classes" />
  return (
    <Detail back="Classes" home="/classes">
      <View style={{ gap: space.s4, paddingBottom: space.s16 }}>
        <Type as="title">Messages</Type>
        <Type as="detail">Private, between you and one teacher. School leaders can read messages too.</Type>
      </View>
      {trouble === 'gone' ? (
        <Empty icon="chatbubbles-outline" title="Messages Are Off" text="Your school isn’t using messages right now. You can still call or email the office." />
      ) : !data ? (
        <Type as="detail">{trouble ? 'Couldn’t load this. Check your signal or Wi-Fi.' : 'Loading…'}</Type>
      ) : data.teachers.length ? (
        <View>{data.teachers.map((t, i) => <Teacher key={t.id} t={t} first={i === 0} timezone={data.timezone} />)}</View>
      ) : (
        <Empty icon="chatbubbles-outline" title="No Teachers Yet" text="Your children’s teachers show up here once the school adds their classes." />
      )}
    </Detail>
  )
}

function Teacher({ t, first, timezone }: { t: TeacherTalk; first: boolean; timezone: string }) {
  const router = useRouter()
  const { colors } = useSchool()
  return (
    <Tap first={first} onPress={() => router.push({ pathname: '/messages/[id]', params: { id: t.id } })} style={s.row}>
      <View style={styles.fill}>
        <Type as="item">{t.name}</Type>
        {t.classes.length ? <Type as="detail">{t.classes.join(', ')}</Type> : null}
        {t.last ? (
          <Type numberOfLines={1} as={t.unread ? 'label' : 'body'}>
            {t.last.mine ? 'You: ' : ''}
            {t.last.body}
          </Type>
        ) : null}
      </View>
      {t.unread ? (
        <View style={[s.count, { backgroundColor: colors.school }]}>
          <Type as="caption" style={{ color: colors.onSchool }}>{t.unread} new</Type>
        </View>
      ) : t.last ? (
        <Type as="caption">{postedWhen(t.last.at, timezone).replace(/^[ty]/, (x) => x.toUpperCase())}</Type>
      ) : null}
    </Tap>
  )
}

const s = StyleSheet.create({
  row: { paddingVertical: space.s12, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: space.s12 },
  count: { borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
})
