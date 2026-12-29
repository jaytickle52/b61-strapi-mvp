import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import type { ComponentProps, ReactNode } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native'
import type { Loaded } from '@/lib/api'
import { useSchool } from '@/lib/school'

/* The app's few shared pieces. Colors and the heading font come from the school. */

export type IconName = ComponentProps<typeof Ionicons>['name']
export const Icon = Ionicons
export const GAP = 20

const SIZES = {
  title: { fontSize: 28, lineHeight: 34 },
  heading: { fontSize: 20, lineHeight: 26 },
  item: { fontSize: 17, lineHeight: 23 },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
} as const

/** Text in the school's colors. Titles and headings use its heading font. */
export function Type({ size = 'body', muted, bold, color, style, ...rest }: TextProps & { size?: keyof typeof SIZES; muted?: boolean; bold?: boolean; color?: string }) {
  const { colors, headingFont } = useSchool()
  const heading = size === 'title' || size === 'heading'
  return (
    <Text
      maxFontSizeMultiplier={heading ? 1.6 : 2}
      {...(heading ? { accessibilityRole: 'header' as const } : {})}
      {...rest}
      style={[
        SIZES[size],
        { color: color ?? (muted ? colors.muted : colors.text) },
        // The heading font is already a bold file; asking for bold again would fake it.
        heading ? (headingFont ? { fontFamily: headingFont } : styles.bold) : (bold || size === 'item') && styles.semibold,
        style,
      ]}
    />
  )
}

export function Button({ label, onPress, icon, quiet, style }: { label: string; onPress: () => void; icon?: IconName; quiet?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useSchool()
  const ink = quiet ? colors.text : colors.onPrimary
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        quiet ? { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background } : { backgroundColor: colors.primary },
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon && <Icon name={icon} size={18} color={ink} />}
      <Text style={[styles.buttonText, { color: ink }]}>{label}</Text>
    </Pressable>
  )
}

export function ShareButton({ title, url }: { title: string; url: string }) {
  return <Button quiet icon="share-outline" label="Share" style={styles.left} onPress={() => Share.share({ title, message: `${title}\n${url}` }).catch(() => {})} />
}

export type Choice = { value: string; label: string }

/** A sideways row of choices (news categories, departments). */
export function Chips({ choices, value, onChange, label }: { choices: Choice[]; value: string; onChange: (v: string) => void; label: string }) {
  const { colors } = useSchool()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityLabel={label} style={styles.chipRow}>
      {choices.map((c) => {
        const on = c.value === value
        return (
          <Pressable
            key={c.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(c.value)}
            style={[styles.chip, { backgroundColor: on ? colors.primary : colors.background, borderColor: on ? colors.primary : colors.line }]}
          >
            <Text style={[styles.chipText, { color: on ? colors.onPrimary : colors.text }]}>{c.label}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** A tappable line with an arrow, for lists of links. */
export function Row({ label, detail, icon, onPress, last }: { label: string; detail?: string | null; icon?: IconName; onPress: () => void; last?: boolean }) {
  const { colors } = useSchool()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }, pressed && styles.pressed]}
    >
      {icon && <Icon name={icon} size={21} color={colors.link} />}
      <View style={styles.fill}>
        <Type>{label}</Type>
        {detail ? <Type size="small" muted>{detail}</Type> : null}
      </View>
      <Icon name="chevron-forward" size={17} color={colors.muted} />
    </Pressable>
  )
}

export function Photo({ uri, alt, style, contain }: { uri: string | null | undefined; alt?: string; style: ComponentProps<typeof Image>['style']; contain?: boolean }) {
  if (!uri) return null
  return <Image source={{ uri }} accessibilityLabel={alt || undefined} accessible={Boolean(alt)} contentFit={contain ? 'contain' : 'cover'} transition={150} style={style} />
}

/** What to show when there's nothing: a plain sentence and, where it helps, something to do. */
export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Type size="item" style={styles.center}>{title}</Type>
      {text ? <Type muted style={styles.center}>{text}</Type> : null}
      {action}
    </View>
  )
}

/** Stands in for a list until something has loaded; null once there is data to draw. */
export function waiting(from: Pick<Loaded<unknown>, 'data' | 'problem' | 'loading' | 'refresh'>, missing = "This isn't available any more."): ReactNode {
  if (from.data) return null
  if (from.problem === 'missing') return <Empty title={missing} />
  if (from.problem === 'offline')
    return <Empty title="Can't connect" text="Check your signal or Wi-Fi, then try again." action={<Button quiet label="Try again" onPress={from.refresh} />} />
  return (
    <View style={styles.empty}>
      <ActivityIndicator accessibilityLabel="Loading" />
    </View>
  )
}

/** Shown above content that came from the phone's saved copy. */
export function OfflineNote({ from }: { from: Loaded<unknown> }) {
  const { colors } = useSchool()
  if (!from.data || from.problem !== 'offline') return null
  return (
    <View accessibilityRole="alert" style={[styles.note, { backgroundColor: colors.card }]}>
      <Icon name="cloud-offline-outline" size={17} color={colors.muted} />
      <Type size="small" muted style={styles.fill}>No connection. This is what was here last time.</Type>
    </View>
  )
}

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  bold: { fontWeight: '700' },
  semibold: { fontWeight: '600' },
  pressed: { opacity: 0.7 },
  center: { textAlign: 'center' },
  pad: { padding: GAP, gap: 16 },
  button: { minHeight: 48, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  left: { alignSelf: 'flex-start' },
  chipRow: { flexGrow: 0 },
  chips: { paddingHorizontal: GAP, gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, borderWidth: 1 },
  chipText: { fontSize: 15, fontWeight: '600' },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  empty: { padding: 32, gap: 14, alignItems: 'center', justifyContent: 'center', minHeight: 220 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: GAP, paddingVertical: 10 },
})
