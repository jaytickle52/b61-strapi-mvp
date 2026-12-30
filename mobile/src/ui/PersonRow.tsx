import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { dial } from '@/lib/links'
import { open } from '@/lib/open'
import { space } from '@/lib/tokens'
import type { Person } from '@/lib/types'
import { Avatar } from './Avatar'
import { IconButton, styles, Type } from './kit'

/** Someone in the directory: tap for all their contact info, or call or email right from the list. */
export function PersonRow({ person: p, first }: { person: Person; first?: boolean }) {
  const router = useRouter()
  return (
    <View style={[s.row, !first && styles.hairline]}>
      <Pressable accessibilityRole="button" onPress={() => router.push(`/person/${p.id}`)} style={({ pressed }) => [s.who, pressed && { opacity: 0.6 }]}>
        <Avatar person={p} />
        <View style={styles.fill}>
          <Type as="item">{p.name}</Type>
          <Type as="detail">{p.role}</Type>
        </View>
      </Pressable>
      {p.phone ? <IconButton icon="call-outline" label={`Call ${p.name}`} onPress={() => open(dial(p.phone!))} /> : null}
      {p.email ? <IconButton icon="mail-outline" label={`Email ${p.name}`} onPress={() => open(`mailto:${p.email}`)} /> : null}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  who: { flex: 1, minHeight: 60, paddingVertical: space.s12, flexDirection: 'row', alignItems: 'center', gap: space.s16 },
})
