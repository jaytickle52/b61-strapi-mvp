import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { dial } from '@/lib/links'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { LinkItem } from '@/lib/types'
import { OfflineNote, Row, styles, Type, usePull, type IconName } from '@/ui/kit'
import { ScreenTitle } from '@/ui/Screen'

const SOCIAL: Record<string, { name: string; icon: IconName }> = {
  facebook: { name: 'Facebook', icon: 'logo-facebook' },
  instagram: { name: 'Instagram', icon: 'logo-instagram' },
  youtube: { name: 'YouTube', icon: 'logo-youtube' },
  x: { name: 'X', icon: 'logo-x' },
  linkedin: { name: 'LinkedIn', icon: 'logo-linkedin' },
  tiktok: { name: 'TikTok', icon: 'logo-tiktok' },
  vimeo: { name: 'Vimeo', icon: 'logo-vimeo' },
}

type Line = { label: string; icon: IconName; go: () => void }

export default function More() {
  const { config } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const pull = usePull(config.refresh)
  const c = config.data!
  const { address, phone, email } = c.contact
  const link = (l: LinkItem): Line => ({ label: l.label, icon: /\.(pdf|docx?|xlsx?)($|\?)/i.test(l.url) ? 'document-text-outline' : 'open-outline', go: () => open(l.url) })
  const place = address && `${c.name}, ${address.replace(/\s*\n\s*/g, ', ')}`

  // Contact comes first: "who do I call" is one of the reasons people open the app.
  const contact: Line[] = [
    ...(phone ? [{ label: 'Call the School', icon: 'call-outline' as const, go: () => open(dial(phone)) }] : []),
    ...(email ? [{ label: 'Email the Office', icon: 'mail-outline' as const, go: () => open(`mailto:${email}`) }] : []),
    ...(place ? [{ label: 'Get Directions', icon: 'location-outline' as const, go: () => open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`) }] : []),
    ...(c.website ? [{ label: 'Visit the Website', icon: 'globe-outline' as const, go: () => open(c.website!) }] : []),
  ]
  // Home has room for two of the school's side buttons; any others are here.
  const rest = c.actions.slice(2)

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScreenTitle>More</ScreenTitle>
      <ScrollView refreshControl={pull} contentContainerStyle={[styles.gutter, { paddingBottom: space.s32, gap: space.s32 }]}>
        <OfflineNote from={config} />
        <Group title="Contact" lines={contact} />
        <Group title="Quick Links" lines={rest.map(link)} />
        {c.links.map((g, i) => <Group key={i} title={g.heading ?? 'Links'} lines={g.links.map(link)} />)}
        <Group title="Follow Along" lines={c.social.map((x) => ({ label: SOCIAL[x.platform]?.name ?? x.platform, icon: SOCIAL[x.platform]?.icon ?? 'link-outline', go: () => open(x.url) }))} />
        <Group title="This App" lines={[{ label: 'Change School', icon: 'swap-horizontal-outline', go: () => router.push('/pick') }]} />
        <Type as="caption">Made by Banner 61. Version {Constants.expoConfig?.version}</Type>
      </ScrollView>
    </View>
  )
}

function Group({ title, lines }: { title: string; lines: Line[] }) {
  if (!lines.length) return null
  return (
    <View>
      <Type as="section" style={{ marginBottom: space.s4 }}>{title}</Type>
      {lines.map((l, i) => <Row key={`${l.label}${i}`} first={i === 0} label={l.label} icon={l.icon} onPress={l.go} />)}
    </View>
  )
}
