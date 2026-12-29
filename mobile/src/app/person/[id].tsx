import { useLocalSearchParams } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { dial } from '@/lib/links'
import { open } from '@/lib/open'
import { useSchoolApi } from '@/lib/school'
import type { Person } from '@/lib/types'
import { Avatar } from '@/ui/Avatar'
import { Html } from '@/ui/Html'
import { Empty, OfflineNote, Row, styles, Type, waiting } from '@/ui/kit'

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const staff = useSchoolApi<{ staff: Person[] }>('/staff')
  const p = staff.data?.staff.find((x) => String(x.id) === id)
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <OfflineNote from={staff} />
      {!p ? (
        (waiting(staff) ?? <Empty title="This person is no longer listed." />)
      ) : (
        <View style={styles.pad}>
          <Avatar person={p} size={112} />
          <View style={{ gap: 4 }}>
            <Type size="title">{p.name}</Type>
            <Type muted>{[p.role, p.department].filter(Boolean).join(' · ')}</Type>
          </View>
          {(p.phone || p.email) && (
            <View>
              {p.phone ? <Row icon="call-outline" label="Call" detail={p.phone} onPress={() => open(dial(p.phone!))} last={!p.email} /> : null}
              {p.email ? <Row icon="mail-outline" label="Email" detail={p.email} onPress={() => open(`mailto:${p.email}`)} last /> : null}
            </View>
          )}
          <Html html={p.html} />
        </View>
      )}
    </ScrollView>
  )
}
