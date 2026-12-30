import { Redirect, useRouter } from 'expo-router'
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native'
import { longDay } from '@/lib/days'
import { useFamily } from '@/lib/family'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { toDoLine } from '@/lib/session'
import { space } from '@/lib/tokens'
import type { ToDo } from '@/lib/types'
import { Empty, Panel, Row, TextLink, Type, type IconName } from '@/ui/kit'
import { Detail } from '@/ui/Screen'
import { SignIn } from '@/ui/SignIn'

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
          {!ready ? null : signedIn ? <List /> : <SignIn intro="Sign permission slips, take a volunteer spot and see what’s due." />}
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

const s = StyleSheet.create({
  page: { paddingTop: space.s8, gap: space.s20 },
  account: { gap: space.s4, paddingTop: space.s12 },
})
