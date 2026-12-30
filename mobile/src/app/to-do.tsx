import { Redirect, useRouter } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'
import { longDay } from '@/lib/days'
import { useFamily, type Trouble } from '@/lib/family'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { toDoLine } from '@/lib/session'
import { color, space } from '@/lib/tokens'
import type { ToDo } from '@/lib/types'
import { Button, Empty, Field, Panel, Problem, Row, TextLink, Type, type IconName } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** What's needed from this family. A parent signs in once with a code sent to their email. */
export default function ToDoScreen() {
  const { follow } = useSchool()
  const { ready, signedIn } = useFamily()
  if (!follow) return <Redirect href="/pick" />
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Detail back="Home" home="/home">
        <View style={s.page}>
          <Type as="title">Your Family’s To Do</Type>
          {!ready ? null : signedIn ? <List /> : <SignIn />}
        </View>
      </Detail>
    </KeyboardAvoidingView>
  )
}

const ICON: Record<ToDo['kind'], IconName> = { sign: 'create-outline', signup: 'people-outline', do: 'checkbox-outline' }

function List() {
  const { data, trouble, refresh, signOut } = useFamily()
  const router = useRouter()
  const go = async (t: ToDo) => {
    if (t.answer) return router.push({ pathname: '/needed/[id]', params: { id: t.id, family: t.answer.family } })
    // The school's side is older than this app: answer on the web, and read the list again after.
    await open(t.page)
    refresh()
  }
  const rows = (list: ToDo[]) => list.map((t, i) => <Row key={`${t.answer?.family}${t.id}`} first={i === 0} icon={t.done ? 'checkmark-circle' : ICON[t.kind]} label={t.title} detail={toDoLine(t, longDay)} onPress={() => go(t)} />)
  const left = data?.toDo.filter((t) => !t.done) ?? []
  const done = data?.toDo.filter((t) => t.done) ?? []
  return (
    <>
      {trouble ? (
        <Panel quiet icon="cloud-offline-outline">
          <Type as="item">{trouble === 'off' ? 'Not Available Right Now' : 'Couldn’t Load Your List'}</Type>
          <Type>{trouble === 'off' ? 'Ask the school office about it.' : 'Check your signal or Wi-Fi.'}</Type>
          <TextLink label="Try Again" onPress={refresh} />
        </Panel>
      ) : !data ? (
        <Type as="detail">Loading…</Type>
      ) : null}
      {data && data.toDo.length === 0 ? <Empty icon="checkmark-circle-outline" title="Nothing Needed Right Now" text="Permission slips, sign-ups and due dates show up here." /> : null}
      {left.length > 0 ? <View>{rows(left)}</View> : null}
      {done.length > 0 ? (
        <View>
          <Type as="section">Done</Type>
          {rows(done)}
        </View>
      ) : null}
      <View style={s.account}>
        {data ? <Type as="detail">Signed in as {data.email}</Type> : null}
        <TextLink label="Sign Out" onPress={signOut} />
      </View>
    </>
  )
}

const SAY: Record<Trouble, string> = {
  offline: 'Couldn’t connect. Check your signal or Wi-Fi, then try again.',
  off: 'Your school hasn’t turned this on yet.',
  too_many: 'That’s a lot of codes. Wait an hour, then try again.',
  email: 'Check the email address.',
  wrong_code: 'That code didn’t work. Check the newest email, or get a new code.',
}

function SignIn() {
  const { sendCode, signIn } = useFamily()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [emailOff, setEmailOff] = useState(false)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const address = email.trim()
  const digits = code.replace(/\D/g, '')

  const send = async () => {
    if (busy || !address) return
    setBusy(true)
    const r = await sendCode(address)
    setBusy(false)
    setTrouble(r.trouble)
    if (r.trouble) return
    setEmailOff(r.emailOff)
    setCode('')
    setSent(address)
  }
  const enter = async () => {
    if (busy || digits.length !== 6) return
    setBusy(true)
    const wrong = await signIn(sent!, digits)
    // Signed in: this form is gone.
    if (wrong) {
      setBusy(false)
      setTrouble(wrong)
    }
  }
  const problem = trouble ? <Problem>{SAY[trouble]}</Problem> : null

  if (sent)
    return (
      <>
        <Type>If the school has {sent} on file, a code is on its way. It can take a minute, and may be in your spam folder.</Type>
        {emailOff ? (
          <Panel quiet icon="information-circle-outline">
            <Type as="item">Email Is in Test Mode</Type>
            <Type>This school isn’t sending email yet, so no code will arrive.</Type>
          </Panel>
        ) : null}
        <View style={{ gap: space.s8 }}>
          <Field label="6-digit code" value={code} onChange={(t) => { setCode(t); setTrouble(null) }} onSubmit={enter} kind="code" bad={Boolean(trouble)} />
          {problem}
        </View>
        <Button main disabled={busy || digits.length !== 6} label={busy ? 'One Moment…' : 'Sign In'} onPress={enter} />
        <TextLink label="Use a Different Email or Get a New Code" onPress={() => { setSent(null); setTrouble(null) }} />
      </>
    )
  return (
    <>
      <Type>Sign permission slips, take a volunteer spot and see what’s due. Enter the email your school has for you, and we’ll send you a code.</Type>
      <View style={{ gap: space.s8 }}>
        <Field label="Your email" value={email} onChange={(t) => { setEmail(t); setTrouble(null) }} onSubmit={send} kind="email" bad={Boolean(trouble)} />
        {problem}
      </View>
      <Button main disabled={busy || !address} label={busy ? 'One Moment…' : 'Email Me a Code'} onPress={send} />
    </>
  )
}

const s = StyleSheet.create({
  page: { paddingTop: space.s8, gap: space.s20 },
  account: { gap: space.s4, paddingTop: space.s12 },
})
