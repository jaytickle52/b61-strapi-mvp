import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useApi } from '@/lib/api'
import { useSchool } from '@/lib/school'
import { color, radius, space } from '@/lib/tokens'
import type { SchoolCard } from '@/lib/types'
import { squareMark } from '@/lib/links'
import { Empty, IconButton, OfflineNote, Photo, Row, Search, styles, Type, Waiting } from '@/ui/kit'

/** First launch: which school do you follow? */
export default function Pick() {
  const { choose, slug } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const schools = useApi<{ schools: SchoolCard[] }>('')
  const [search, setSearch] = useState('')
  const all = schools.data?.schools
  const shown = useMemo(() => (all ?? []).filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase())), [all, search])
  const back = Boolean(slug) && router.canGoBack()

  return (
    <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top + (back ? 2 : space.s16) }}>
      {back ? (
        <View style={{ paddingHorizontal: space.s8 }}>
          <IconButton icon="close" label="Keep my school" onPress={() => router.back()} />
        </View>
      ) : null}
      <View style={s.head}>
        <View style={{ gap: space.s4 }}>
          <Type as="title">Find Your School</Type>
          <Type>News, events and closings from the school you choose.</Type>
        </View>
        {(all?.length ?? 0) > 1 ? <Search value={search} onChange={setSearch} placeholder="School name" label="Search for your school" /> : null}
        <OfflineNote from={schools} />
      </View>
      <Waiting on={schools} />
      {schools.data ? (
        <FlatList
          data={shown}
          keyExtractor={(x) => x.slug}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.gutter, { paddingBottom: insets.bottom + space.s32 }]}
          ListEmptyComponent={<Empty title="No School by That Name" text="Check the spelling. Your school may not be in the app yet." />}
          renderItem={({ item, index }) => {
            const mark = squareMark(item)
            return (
              <Row
                person
                first={index === 0}
                label={item.name}
                start={mark ? <Photo uri={mark} contain style={s.mark} /> : undefined}
                onPress={async () => {
                  await choose(item.slug)
                  // Back to the tabs already open, when changing school; otherwise opens them.
                  router.dismissTo('/home')
                }}
              />
            )
          }}
        />
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  head: { paddingHorizontal: space.s20, paddingBottom: space.s12, gap: space.s16 },
  mark: { width: 44, height: 44, borderRadius: radius.control },
})
