import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { dial } from '@/lib/links'
import { open } from '@/lib/open'
import { useSchool, useSchoolApi } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { Person } from '@/lib/types'
import { Avatar } from '@/ui/Avatar'
import { Empty, OfflineNote, Row, Type, Waiting } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const office = useSchool().config.data?.contact.phone
  const staff = useSchoolApi<{ staff: Person[] }>('/staff')
  const p = staff.data?.staff.find((x) => String(x.id) === id)
  return (
    <Detail back="Directory" home="/directory">
      <Waiting on={staff} />
      {staff.data && !p ? <Empty title="No Longer Listed" text="The school may have changed its directory." /> : null}
      {p ? (
        <View style={{ gap: space.s20, paddingTop: space.s8 }}>
          <OfflineNote from={staff} />
          <Avatar person={p} size={96} />
          <View style={{ gap: space.s4 }}>
            <Type as="title">{p.name}</Type>
            <Type as="detail">{p.department && !p.role.toLowerCase().includes(p.department.toLowerCase()) ? `${p.role}, ${p.department}` : p.role}</Type>
          </View>
          {p.phone || p.email ? (
            <View>
              {p.phone ? <Row first icon="call-outline" label="Call" detail={p.phone} onPress={() => open(dial(p.phone!))} /> : null}
              {p.email ? <Row first={!p.phone} icon="mail-outline" label="Email" detail={p.email} onPress={() => open(`mailto:${p.email}`)} /> : null}
            </View>
          ) : (
            <View style={{ gap: space.s12 }}>
              <Type>No contact info is listed for {p.name}.{office ? ' The school office can help you reach them.' : ''}</Type>
              {office ? <Row first icon="call-outline" label="Call the School Office" detail={office} onPress={() => open(dial(office))} /> : null}
            </View>
          )}
        </View>
      ) : null}
    </Detail>
  )
}
