import { Redirect, useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import type { AlertResult } from '@/lib/push'
import { useSchool } from '@/lib/school'
import { space } from '@/lib/tokens'
import { Button, Panel, Type } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** Urgent alerts on or off. Explains first: iPhone only lets an app ask once. */
export default function Alerts() {
  const first = Boolean(useLocalSearchParams<{ first?: string }>().first)
  const { config, follow, setAlerts } = useSchool()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<AlertResult | 'off' | null>(null)
  if (!follow) return <Redirect href="/pick" />
  const on = follow.alerts
  const leave = () => (router.canGoBack() ? router.back() : router.replace(first ? '/home' : '/more'))

  const change = async () => {
    setBusy(true)
    const r = await setAlerts(!on)
    setBusy(false)
    if (r === 'on' && first) return leave()
    setResult(r)
  }
  return (
    <Detail back={first ? 'Home' : 'More'} home={first ? '/home' : '/more'}>
      <View style={{ paddingTop: space.s8, gap: space.s20 }}>
        <View style={{ gap: space.s4 }}>
          <Type as="title">{on ? 'Urgent Alerts Are On' : 'Get Urgent Alerts'}</Type>
          <Type>{config.data?.name ?? 'Your school'} can send closings, delays and safety news to this phone. Only urgent announcements are sent, never everyday news.</Type>
        </View>
        {result === 'blocked' ? (
          <Panel quiet icon="notifications-off-outline">
            <Type as="item">Notifications Are Off for This App</Type>
            <Type>Turn them on in your phone’s settings, then come back here.</Type>
          </Panel>
        ) : result === 'failed' ? (
          <Panel quiet icon="cloud-offline-outline">
            <Type as="item">That Didn’t Work</Type>
            <Type>Check your signal or Wi-Fi, then try again.</Type>
          </Panel>
        ) : null}
        {result === 'blocked' ? <Button label="Open Settings" onPress={() => Linking.openSettings()} /> : null}
        <Button main={!on} disabled={busy} label={busy ? 'One Moment…' : on ? 'Turn Off Alerts' : 'Turn On Alerts'} onPress={change} />
        {first && !on ? <Button label="Not Now" onPress={leave} /> : null}
      </View>
    </Detail>
  )
}
