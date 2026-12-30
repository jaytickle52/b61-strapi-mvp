import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useFamily } from '@/lib/family'
import { useSchool, useSchoolApi } from '@/lib/school'
import { teacherGroups } from '@/lib/teachers'
import { space } from '@/lib/tokens'
import type { Person } from '@/lib/types'
import { PersonRow } from '@/ui/PersonRow'
import { Button, Empty, Filters, OfflineNote, Search, styles, Switcher, Type, usePull, Waiting } from '@/ui/kit'
import { ScreenTitle } from '@/ui/Screen'

type Show = 'all' | 'mine'

export default function Directory() {
  const insets = useSafeAreaInsets()
  const staff = useSchoolApi<{ staff: Person[] }>('/staff')
  const pull = usePull(staff.refresh)
  const [show, setShow] = useState<Show>('all')
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState('')
  const all = staff.data?.staff
  const departments = useMemo(() => [...new Set((all ?? []).map((p) => p.department).filter((d): d is string => Boolean(d)))], [all])
  // Until the school says who teaches what, there are no teachers to pick out.
  const teachers = all?.some((p) => p.teaches?.length)
  const mine = Boolean(teachers) && show === 'mine'
  const department = departments.includes(picked) ? picked : ''
  const q = search.trim().toLowerCase()
  const shown = (all ?? []).filter(
    (p) => (!department || p.department === department) && (!q || [p.name, p.role, p.department].some((x) => x?.toLowerCase().includes(q))),
  )

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle>Directory</ScreenTitle>
      {teachers ? (
        <View style={[styles.gutter, { paddingBottom: space.s12 }]}>
          <Switcher label="Who to show" value={show} onChange={(v) => setShow(v as Show)} choices={[{ value: 'all', label: 'Everyone' }, { value: 'mine', label: 'My Teachers' }]} />
        </View>
      ) : null}
      {all?.length && !mine ? (
        <View style={{ paddingBottom: space.s4, gap: space.s4 }}>
          <View style={styles.gutter}>
            <Search value={search} onChange={setSearch} placeholder="Name or role" label="Search the directory" />
          </View>
          {departments.length > 1 ? (
            <Filters label="Department" value={department} onChange={setPicked} choices={[{ value: '', label: 'Everyone' }, ...departments.map((d) => ({ value: d, label: d }))]} />
          ) : null}
        </View>
      ) : null}
      <OfflineNote from={staff} style={[styles.gutter, { paddingVertical: space.s8 }]} />
      <Waiting on={staff} />
      {all && mine ? (
        <ScrollView contentContainerStyle={[styles.gutter, { paddingBottom: space.s32 }]} refreshControl={pull}>
          <MyTeachers staff={all} />
        </ScrollView>
      ) : all ? (
        <FlatList
          data={shown}
          keyExtractor={(p) => String(p.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.gutter, { paddingBottom: space.s32 }]}
          refreshControl={pull}
          ListEmptyComponent={
            all.length ? <Empty title="No One by That Name or Role" text="Try a last name, or a word like kindergarten." /> : <Empty icon="people-outline" title="No Staff Listed Yet" text="People show up here as the school adds them." />
          }
          renderItem={({ item: p, index }) => <PersonRow person={p} first={index === 0} />}
        />
      ) : null}
    </View>
  )
}

/** Each child's teachers, or each picked grade's for a parent who hasn't signed in. */
function MyTeachers({ staff }: { staff: Person[] }) {
  const router = useRouter()
  const { config, grades } = useSchool()
  const { signedIn, data, trouble } = useFamily()
  const offered = config.data?.grades ?? []
  const groups = teacherGroups(staff, data?.children, offered.filter((g) => grades.includes(g.value)))
  if (!groups.length) {
    if (signedIn && !data && !trouble) return <Type as="detail">Loading…</Type>
    const canSignIn = config.data?.toDo && !signedIn
    return (
      <Empty
        icon="school-outline"
        title="See Your Children’s Teachers"
        text={canSignIn ? 'Sign in with the email your school has for you.' : offered.length ? 'Pick the grades your children are in.' : 'We couldn’t load your children just now. Try again in a bit.'}
        action={
          canSignIn ? <Button main label="Sign In" onPress={() => router.push('/to-do')} /> : offered.length ? <Button main label="Pick Grades" onPress={() => router.push('/grades')} /> : undefined
        }
      />
    )
  }
  return groups.map((g, i) => (
    <View key={i} style={{ marginTop: i ? space.s32 : space.s8 }}>
      <Type as="section">{g.title}</Type>
      {g.teachers.length ? g.teachers.map((p, n) => <PersonRow key={p.id} person={p} first={n === 0} />) : <Type as="detail">The school hasn’t listed teachers for this grade yet.</Type>}
    </View>
  ))
}
