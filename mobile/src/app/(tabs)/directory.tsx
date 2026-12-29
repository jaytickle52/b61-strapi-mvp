import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native'
import { useSchool, useSchoolApi } from '@/lib/school'
import type { Person } from '@/lib/types'
import { Avatar } from '@/ui/Avatar'
import { Chips, Empty, GAP, Icon, OfflineNote, styles, Type, waiting } from '@/ui/kit'

export default function Directory() {
  const { colors } = useSchool()
  const router = useRouter()
  const staff = useSchoolApi<{ staff: Person[] }>('/staff')
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState('')
  const [pulling, setPulling] = useState(false)
  const all = staff.data?.staff
  const departments = useMemo(() => [...new Set((all ?? []).map((p) => p.department).filter((d): d is string => Boolean(d)))], [all])
  const department = departments.includes(picked) ? picked : ''
  const q = search.trim().toLowerCase()
  const shown = (all ?? []).filter(
    (p) => (!department || p.department === department) && (!q || [p.name, p.role, p.department].some((x) => x?.toLowerCase().includes(q))),
  )

  return (
    <View style={styles.fill}>
      <OfflineNote from={staff} />
      {waiting(staff) ?? (
        <FlatList
          data={shown}
          keyExtractor={(p) => String(p.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={async () => {
                setPulling(true)
                await staff.refresh()
                setPulling(false)
              }}
            />
          }
          ListHeaderComponent={
            all?.length ? (
              <View style={s.head}>
                <View style={[s.search, { borderColor: colors.line }]}>
                  <Icon name="search" size={19} color={colors.muted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Name or role"
                    placeholderTextColor={colors.muted}
                    accessibilityLabel="Search staff by name or role"
                    autoCorrect={false}
                    clearButtonMode="while-editing"
                    style={[s.input, { color: colors.text }]}
                  />
                </View>
                {departments.length > 1 && (
                  <Chips label="Departments" value={department} onChange={setPicked} choices={[{ value: '', label: 'Everyone' }, ...departments.map((d) => ({ value: d, label: d }))]} />
                )}
              </View>
            ) : undefined
          }
          ListEmptyComponent={<Empty title={all?.length ? 'No one matches that' : 'No staff listed yet'} />}
          renderItem={({ item: p }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/person/${p.id}`)}
              style={({ pressed }) => [s.person, { borderColor: colors.line }, pressed && styles.pressed]}
            >
              <Avatar person={p} size={52} />
              <View style={styles.fill}>
                <Type size="item">{p.name}</Type>
                <Type size="small" muted>{p.role}</Type>
              </View>
              <Icon name="chevron-forward" size={17} color={colors.muted} />
            </Pressable>
          )}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  head: { paddingTop: 14, paddingBottom: 6, gap: 12 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, marginHorizontal: GAP },
  input: { flex: 1, minHeight: 48, fontSize: 16 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: GAP, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
})
