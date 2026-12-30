import { Redirect, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native'
import { useFamily } from '@/lib/family'
import { useConversation } from '@/lib/messages'
import { sentWhen } from '@/lib/posts'
import { useSchool } from '@/lib/school'
import { color, radius, space } from '@/lib/tokens'
import type { Message } from '@/lib/types'
import { Empty, Problem, Type } from '@/ui/kit'
import { Detail } from '@/ui/Screen'
import { WriteBox } from '@/ui/WriteBox'

const MAX = 1500

/** One conversation with a teacher, newest at the bottom. */
export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { follow } = useSchool()
  const { ready, signedIn } = useFamily()
  const { data, trouble, send } = useConversation(id)
  const [problem, setProblem] = useState<string | null>(null)
  if (!follow) return <Redirect href="/pick" />
  if (ready && !signedIn) return <Redirect href="/classes" />
  const { name, classes } = data?.teacher ?? { name: '', classes: [] }
  const write = data?.canWrite && trouble !== 'gone' && (
    <View style={{ gap: space.s4 }}>
      {problem ? <Problem>{problem}</Problem> : null}
      <WriteBox
        label={`Write to ${name}`}
        send="Send message"
        maxLength={MAX}
        onSend={async (body) => {
          const wrong = await send(body)
          setProblem(wrong)
          return !wrong
        }}
      />
      <Type as="caption">Only {name} and school leaders can read this.</Type>
    </View>
  )
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Detail back="Messages" home="/messages" footer={write || undefined} newest={data?.messages.length}>
        {trouble === 'gone' ? (
          <Empty title="This Isn’t Open Anymore" text="Your school may have turned messages off." />
        ) : !data ? (
          <Type as="detail">{trouble ? 'Couldn’t load this. Check your signal or Wi-Fi.' : 'Loading…'}</Type>
        ) : (
          <View style={{ gap: space.s20 }}>
            <View style={{ gap: space.s4 }}>
              <Type as="title">{name}</Type>
              {classes.length ? <Type as="detail">{classes.join(', ')}</Type> : null}
            </View>
            {data.messages.length ? data.messages.map((m) => <Bubble key={m.id} m={m} timezone={data.timezone} />) : <Type>Say hello, ask a question, or let {name} know about something at home.</Type>}
            {data.canWrite ? null : <Type as="detail">You can read this, but {name} doesn’t teach your child right now.</Type>}
          </View>
        )}
      </Detail>
    </KeyboardAvoidingView>
  )
}

function Bubble({ m, timezone }: { m: Message; timezone: string }) {
  const { colors } = useSchool()
  return (
    <View style={{ gap: space.s4, alignItems: m.mine ? 'flex-end' : 'flex-start' }}>
      <View style={[s.bubble, { backgroundColor: m.mine ? colors.schoolTint : color.soft }]}>
        <Type selectable style={{ color: color.ink }}>{m.body}</Type>
      </View>
      <Type as="caption">
        {m.mine ? '' : `${m.name}, `}
        {sentWhen(m.at, timezone)}
      </Type>
    </View>
  )
}

const s = StyleSheet.create({ bubble: { maxWidth: '85%', borderRadius: radius.panel, paddingHorizontal: space.s16, paddingVertical: space.s12 } })
