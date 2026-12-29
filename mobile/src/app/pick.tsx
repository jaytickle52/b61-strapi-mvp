import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApi } from '@/lib/api'
import { readableOn } from '@/lib/color'
import { useSchool } from '@/lib/school'
import type { SchoolCard } from '@/lib/types'
import { Empty, GAP, Icon, OfflineNote, Photo, styles, Type, waiting } from '@/ui/kit'

/** First launch: which school do you follow? */
export default function Pick() {
  const { choose, colors, slug } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const schools = useApi<{ schools: SchoolCard[] }>('')
  const [search, setSearch] = useState('')
  const all = schools.data?.schools
  const shown = useMemo(() => (all ?? []).filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase())), [all, search])

  return (
    <View style={[styles.fill, { backgroundColor: colors.background, paddingTop: insets.top + 24 }]}>
      <View style={s.head}>
        {slug && router.canGoBack() ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Keep my school and go back" onPress={() => router.back()} style={s.back}>
            <Icon name="arrow-back" size={24} color={colors.text} />
          </Pressable>
        ) : null}
        <Type size="title">Find your school</Type>
        <Type muted>News, events and alerts from the school you choose.</Type>
        {(all?.length ?? 0) > 1 && (
          <View style={[s.search, { borderColor: colors.line }]}>
            <Icon name="search" size={19} color={colors.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="School name"
              placeholderTextColor={colors.muted}
              accessibilityLabel="School name"
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={[s.input, { color: colors.text }]}
            />
          </View>
        )}
      </View>
      <OfflineNote from={schools} />
      {waiting(schools) ?? (
        <FlatList
          data={shown}
          keyExtractor={(x) => x.slug}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: GAP, paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={<Empty title="No school by that name" text="Check the spelling. Your school may not be in the app yet." />}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: item.slug === slug }}
              onPress={async () => {
                await choose(item.slug)
                router.dismissTo('/home')
              }}
              style={({ pressed }) => [s.school, { borderColor: colors.line }, pressed && styles.pressed]}
            >
              {item.icon ? (
                <Photo uri={item.icon} contain style={s.icon} />
              ) : (
                <View style={[s.icon, s.letter, { backgroundColor: item.primaryColor }]}>
                  <Type size="item" color={readableOn(item.primaryColor)}>{item.name[0]}</Type>
                </View>
              )}
              <Type size="item" style={styles.fill}>{item.name}</Type>
              <Icon name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          )}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  head: { paddingHorizontal: GAP, paddingBottom: 12, gap: 8 },
  back: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, marginTop: 10 },
  input: { flex: 1, minHeight: 48, fontSize: 16 },
  school: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  icon: { width: 44, height: 44, borderRadius: 8 },
  letter: { alignItems: 'center', justifyContent: 'center' },
})
