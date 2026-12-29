import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { canAlert } from '@/lib/push'
import { useSchool } from '@/lib/school'
import { space } from '@/lib/tokens'
import { Button, CheckRow, Type } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** Which grades to show. Right after the school's code, and from More. */
export default function Grades() {
  const first = Boolean(useLocalSearchParams<{ first?: string }>().first)
  const { config, follow, grades, setGrades } = useSchool()
  const router = useRouter()
  const [picked, setPicked] = useState(grades)
  if (!follow) return <Redirect href="/pick" />
  const offered = config.data?.grades ?? []

  const done = () => {
    setGrades(picked)
    if (first && canAlert && !follow.alerts) router.replace('/alerts?first=1')
    else if (router.canGoBack()) router.back()
    else router.replace('/more')
  }
  return (
    <Detail back={first ? 'Home' : 'More'} home={first ? '/home' : '/more'}>
      <View style={{ paddingTop: space.s8, gap: space.s20 }}>
        <View style={{ gap: space.s4 }}>
          <Type as="title">Which Grades Are Your Children In?</Type>
          <Type>You’ll see news and events for those grades, and everything for the whole school. This stays on your phone, and with the school only if you turn on alerts.</Type>
        </View>
        <View>
          {offered.map((g, i) => (
            <CheckRow key={g.value} first={i === 0} label={g.label} on={picked.includes(g.value)} onPress={() => setPicked((p) => (p.includes(g.value) ? p.filter((x) => x !== g.value) : [...p, g.value]))} />
          ))}
        </View>
        <Button main label={picked.length ? 'Save' : 'Show Everything'} onPress={done} />
      </View>
    </Detail>
  )
}
