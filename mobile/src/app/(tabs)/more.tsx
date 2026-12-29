import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { ScrollView, StyleSheet, View } from 'react-native'
import { dial } from '@/lib/links'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { GAP, OfflineNote, Row, Type, type IconName } from '@/ui/kit'

const SOCIAL: Record<string, { name: string; icon: IconName }> = {
  facebook: { name: 'Facebook', icon: 'logo-facebook' },
  instagram: { name: 'Instagram', icon: 'logo-instagram' },
  youtube: { name: 'YouTube', icon: 'logo-youtube' },
  x: { name: 'X', icon: 'logo-x' },
  linkedin: { name: 'LinkedIn', icon: 'logo-linkedin' },
  tiktok: { name: 'TikTok', icon: 'logo-tiktok' },
  vimeo: { name: 'Vimeo', icon: 'logo-vimeo' },
}

type Line = { label: string; detail?: string | null; icon?: IconName; go: () => void }

export default function More() {
  const { config } = useSchool()
  const router = useRouter()
  const c = config.data!
  const { address, phone, email } = c.contact
  const contact: Line[] = [
    ...(phone ? [{ label: 'Call the school', detail: phone, icon: 'call-outline' as const, go: () => open(dial(phone)) }] : []),
    ...(email ? [{ label: 'Email the school', detail: email, icon: 'mail-outline' as const, go: () => open(`mailto:${email}`) }] : []),
    ...(address
      ? [{ label: 'Directions', detail: address, icon: 'location-outline' as const, go: () => open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${address.replace(/\s*\n\s*/g, ', ')}`)}`) }]
      : []),
    ...(c.website ? [{ label: 'Website', icon: 'globe-outline' as const, go: () => open(c.website!) }] : []),
  ]
  const link = (l: { label: string; url: string }): Line => ({ label: l.label, go: () => open(l.url) })

  return (
    <ScrollView contentContainerStyle={s.scroll}>
      <OfflineNote from={config} />
      <Group title={c.name} lines={contact} />
      {c.actions.length > 0 && <Group title="Quick links" lines={c.actions.map(link)} />}
      {c.links.map((g, i) => (
        <Group key={i} title={g.heading ?? 'Links'} lines={g.links.map(link)} />
      ))}
      <Group
        title="Follow along"
        lines={c.social.map((x) => ({ label: SOCIAL[x.platform]?.name ?? x.platform, icon: SOCIAL[x.platform]?.icon ?? 'link-outline', go: () => open(x.url) }))}
      />
      <Group title="This app" lines={[{ label: 'Change school', icon: 'swap-horizontal', go: () => router.push('/pick') }]} />
      <Type size="small" muted style={s.version}>Made by Banner 61. Version {Constants.expoConfig?.version}</Type>
    </ScrollView>
  )
}

function Group({ title, lines }: { title: string; lines: Line[] }) {
  if (!lines.length) return null
  return (
    <View style={s.group}>
      <Type size="heading">{title}</Type>
      {lines.map((l, i) => (
        <Row key={`${l.label}${i}`} label={l.label} detail={l.detail} icon={l.icon} onPress={l.go} last={i === lines.length - 1} />
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  scroll: { paddingBottom: 32 },
  group: { paddingHorizontal: GAP, paddingTop: 24 },
  version: { paddingHorizontal: GAP, paddingTop: 28 },
})
