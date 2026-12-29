import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSchoolApi } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { Person } from '@/lib/types'
import { Avatar } from '@/ui/Avatar'
import { Empty, Filters, OfflineNote, Row, Search, styles, usePull, Waiting } from '@/ui/kit'
import { ScreenTitle } from '@/ui/Screen'

export default function Directory() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const staff = useSchoolApi<{ staff: Person[] }>('/staff')
  const pull = usePull(staff.refresh)
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState('')
  const all = staff.data?.staff
  const departments = useMemo(() => [...new Set((all ?? []).map((p) => p.department).filter((d): d is string => Boolean(d)))], [all])
  const department = departments.includes(picked) ? picked : ''
  const q = search.trim().toLowerCase()
  const shown = (all ?? []).filter(
    (p) => (!department || p.department === department) && (!q || [p.name, p.role, p.department].some((x) => x?.toLowerCase().includes(q))),
  )

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle>Directory</ScreenTitle>
      {all?.length ? (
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
      {all ? (
        <FlatList
          data={shown}
          keyExtractor={(p) => String(p.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.gutter, { paddingBottom: space.s32 }]}
          refreshControl={pull}
          ListEmptyComponent={
            all.length ? <Empty title="No One by That Name or Role" text="Try a last name, or a word like kindergarten." /> : <Empty icon="people-outline" title="No Staff Listed Yet" text="People show up here as the school adds them." />
          }
          renderItem={({ item: p, index }) => (
            <Row person first={index === 0} label={p.name} detail={p.role} start={<Avatar person={p} />} onPress={() => router.push(`/person/${p.id}`)} />
          )}
        />
      ) : null}
    </View>
  )
}
