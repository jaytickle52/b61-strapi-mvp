import { Redirect, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'
import { longDay } from '@/lib/days'
import { useFamily } from '@/lib/family'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { toDoLine } from '@/lib/session'
import { space } from '@/lib/tokens'
import type { Said, ToDo } from '@/lib/types'
import { Html } from '@/ui/Html'
import { Button, Empty, Field, Panel, Problem, styles, Switcher, Type } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** One thing the school needs: read it, then sign, take a spot or mark it done. */
export default function NeededScreen() {
  const { id, family } = useLocalSearchParams<{ id: string; family?: string }>()
  const { follow } = useSchool()
  const { ready, signedIn, data, trouble } = useFamily()
  if (!follow) return <Redirect href="/pick" />
  if (ready && !signedIn) return <Redirect href="/to-do" />
  const t = data?.toDo.find((x) => x.id === id && x.answer?.family === family)
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Detail back="To Do" home="/to-do">
        {t ? (
          <View style={s.page}>
            <View style={{ gap: space.s4 }}>
              <Type as="title">{t.title}</Type>
              <Type as="detail">{toDoLine(t, longDay)}</Type>
            </View>
            <Html html={t.html} />
            {t.kind === 'sign' ? <Slip t={t} /> : t.kind === 'signup' ? <Spots t={t} /> : <Task t={t} />}
            <Type as="detail">You can change your answer until {longDay(t.dueOn)}.</Type>
          </View>
        ) : data ? (
          <Empty title="This Isn’t Open Anymore" text="It may be past its date, or the school took it down." />
        ) : (
          <Type as="detail">{trouble ? 'Couldn’t load this. Check your signal or Wi-Fi.' : 'Loading…'}</Type>
        )}
      </Detail>
    </KeyboardAvoidingView>
  )
}

/** Sends one answer at a time and keeps what went wrong. */
function useAnswer(t: ToDo) {
  const { answer } = useFamily()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const send = async (said: Said) => {
    if (busy) return false
    setBusy(true)
    const wrong = await answer(t, said)
    setBusy(false)
    setProblem(wrong)
    return !wrong
  }
  return { busy, problem, send }
}

function Slip({ t }: { t: ToDo }) {
  const { children, words } = t.answer!
  const { busy, problem, send } = useAnswer(t)
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(children.flatMap((c) => (c.yes === null ? [] : [[c.id, c.yes]]))))
  const [name, setName] = useState(children.find((c) => c.signedBy)?.signedBy ?? '')
  const [sent, setSent] = useState(false)
  const ready = children.every((c) => c.id in picked) && name.trim().length > 1
  const sign = async () => {
    if (ready) setSent(await send({ slip: Object.fromEntries(children.map((c) => [c.id, picked[c.id]])), name: name.trim(), words }))
  }
  return (
    <>
      {children.map((c) => (
        <View key={c.id} style={{ gap: space.s8 }}>
          <Type as="label">{c.firstName}</Type>
          <Switcher
            label={`Your answer for ${c.firstName}`}
            value={c.id in picked ? (picked[c.id] ? 'yes' : 'no') : ''}
            onChange={(v) => {
              setPicked((p) => ({ ...p, [c.id]: v === 'yes' }))
              setSent(false)
            }}
            choices={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
          />
        </View>
      ))}
      <Field label="Sign by typing your full name" kind="name" value={name} onChange={(v) => { setName(v); setSent(false) }} onSubmit={sign} />
      {problem ? <Problem>{problem}</Problem> : null}
      {sent ? (
        <View accessibilityLiveRegion="polite">
          <Panel quiet icon="checkmark-circle-outline">
            <Type as="item">Thank You</Type>
            <Type>The school has your answer.</Type>
          </Panel>
        </View>
      ) : (
        <Button main disabled={busy || !ready} label={busy ? 'One Moment…' : t.done ? 'Change My Answer' : 'Sign and Send'} onPress={sign} />
      )}
    </>
  )
}

function Spots({ t }: { t: ToDo }) {
  const { busy, problem, send } = useAnswer(t)
  return (
    <View>
      {problem ? <Problem>{problem}</Problem> : null}
      {t.answer!.spots.map((x, i) => (
        <View key={x.id} style={[s.spot, i > 0 && styles.hairline]}>
          <View style={styles.fill}>
            <Type as="label">{x.label}</Type>
            <Type as="detail">{x.mine ? 'You’re signed up' : x.left === 0 ? 'Full' : `${x.left} left`}</Type>
          </View>
          {x.mine || x.left > 0 ? <Button disabled={busy} label={x.mine ? 'Cancel' : 'Sign Up'} spoken={`${x.mine ? 'Cancel' : 'Sign Up'}: ${x.label}`} onPress={() => send({ spot: x.id, on: !x.mine })} /> : null}
        </View>
      ))}
    </View>
  )
}

function Task({ t }: { t: ToDo }) {
  const { busy, problem, send } = useAnswer(t)
  return (
    <View style={styles.stack}>
      {t.url && !t.done ? <Button main label="Open the Link" onPress={() => open(t.url!)} /> : null}
      <Button main={!t.url && !t.done} disabled={busy} label={busy ? 'One Moment…' : t.done ? 'Not Done After All' : 'Mark as Done'} onPress={() => send({ done: !t.done })} />
      {problem ? <Problem>{problem}</Problem> : null}
    </View>
  )
}

const s = StyleSheet.create({
  page: { paddingTop: space.s8, gap: space.s20 },
  spot: { minHeight: 68, paddingVertical: space.s12, flexDirection: 'row', alignItems: 'center', gap: space.s16 },
})
