import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native'
import type { Loaded } from '@/lib/api'
import { useSchool } from '@/lib/school'
import { color, font, radius, space, type } from '@/lib/tokens'
import { savedWhen } from '@/lib/when'

/*
 * The School App Design System's components (see lib/tokens.ts for the link).
 * Its rules that matter most here: the school color means "tap here", one main
 * button per screen, red only for urgent, lines instead of cards.
 */

export type IconName = ComponentProps<typeof Ionicons>['name']
export const Icon = Ionicons

/** Text in one of the system's styles. */
export function Type({ as = 'body', style, ...rest }: TextProps & { as?: keyof typeof type }) {
  return <Text {...(as === 'title' || as === 'section' ? { accessibilityRole: 'header' as const } : {})} {...rest} style={[type[as], styles.numbers, style]} />
}

/** Starts an action. `main` is the screen's one button in the school color; the rest are white. */
export function Button({ label, onPress, icon, main, disabled, style }: { label: string; onPress: () => void; icon?: IconName; main?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useSchool()
  const ink = disabled ? color.muted : main ? colors.onSchool : color.ink
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => {
        const fill = disabled ? color.soft : main ? (pressed ? colors.schoolDeep : colors.school) : pressed ? color.soft : color.white
        return [styles.button, { backgroundColor: fill, borderColor: main || disabled ? fill : color.edge }, style]
      }}
    >
      {icon && <Icon name={icon} size={20} color={ink} />}
      <Type as="action" style={[styles.buttonText, { color: ink }]}>{label}</Type>
    </Pressable>
  )
}

/** An icon alone. `label` is spoken. */
export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: color.soft }]}>
      <Icon name={icon} size={24} color={color.ink} />
    </Pressable>
  )
}

/** A link that stands alone, inside a notice. */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useSchool()
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.textLink}>
      <Type as="action" style={{ color: colors.school, textDecorationLine: 'underline' }}>{label}</Type>
    </Pressable>
  )
}

export type Choice = { value: string; label: string }
type Choosing = { choices: Choice[]; value: string; onChange: (v: string) => void; label: string }

/** Narrows a list by topic. Runs off the edge of the screen to show there is more. */
export function Filters({ choices, value, onChange, label }: Choosing) {
  const { colors } = useSchool()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={label} style={styles.filterRow} contentContainerStyle={styles.filters}>
      {choices.map((c) => {
        const on = c.value === value
        return (
          // 48px to tap, 40px to look at.
          <Pressable key={c.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(c.value)} style={styles.filterTap}>
            <View style={[styles.filter, on ? { backgroundColor: colors.school, borderColor: colors.school } : { borderColor: color.edge }]}>
              <Type as={on ? 'action' : 'label'} style={on && { color: colors.onSchool }}>{c.label}</Type>
            </View>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** Two or three views of the same content. */
export function Switcher({ choices, value, onChange, label }: Choosing) {
  return (
    <View accessibilityLabel={label} style={styles.switcher}>
      {choices.map((c) => {
        const on = c.value === value
        return (
          <Pressable key={c.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(c.value)} hitSlop={{ top: 3, bottom: 3 }} style={[styles.switch, on && styles.switchOn]}>
            <Type as={on ? 'action' : 'label'} style={!on && { color: color.text }}>{c.label}</Type>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Search({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  const { colors } = useSchool()
  const [focused, setFocused] = useState(false)
  return (
    <View style={[styles.search, focused && { borderColor: colors.school, borderWidth: 2, paddingHorizontal: 13 }]}>
      <Icon name="search-outline" size={20} color={color.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={color.muted}
        accessibilityLabel={label}
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.searchInput}
      />
    </View>
  )
}

/** The whole row opens something: tinted edge to edge while pressed, split by a hairline inside the gutters. */
export function Tap({ onPress, first, style, children, ...a11y }: { onPress: () => void; first?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode; accessibilityLabel?: string }) {
  const { colors } = useSchool()
  return (
    <Pressable accessibilityRole="button" {...a11y} onPress={onPress} style={({ pressed }) => [styles.tap, pressed && { backgroundColor: colors.schoolTint }]}>
      <View style={[!first && styles.hairline, style]}>{children}</View>
    </Pressable>
  )
}

/** A person, link or setting. */
export function Row({ label, detail, icon, start, onPress, first, person }: { label: string; detail?: string | null; icon?: IconName; start?: ReactNode; onPress: () => void; first?: boolean; person?: boolean }) {
  return (
    <Tap onPress={onPress} first={first} style={styles.row}>
      {start ?? (icon ? <Icon name={icon} size={24} color={color.text} /> : null)}
      <View style={styles.fill}>
        <Type as={person ? 'item' : 'label'}>{label}</Type>
        {detail ? <Type as="detail">{detail}</Type> : null}
      </View>
      <Icon name="chevron-forward" size={18} color={color.muted} />
    </Tap>
  )
}

/** A row that is on or off: a check at the right, in the school color. */
export function CheckRow({ label, on, onPress, first }: { label: string; on: boolean; onPress: () => void; first?: boolean }) {
  const { colors } = useSchool()
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={({ pressed }) => [styles.tap, pressed && { backgroundColor: colors.schoolTint }]}>
      <View style={[!first && styles.hairline, styles.row]}>
        <Type as="label" style={styles.fill}>{label}</Type>
        <Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? colors.school : color.fieldEdge} />
      </View>
    </Pressable>
  )
}

/** A soft panel with an icon: notices on Home, notes in a story. Never put one inside another. */
export function Panel({ icon, urgent, quiet, children }: { icon: IconName; urgent?: boolean; quiet?: boolean; children: ReactNode }) {
  const { colors } = useSchool()
  return (
    <View accessibilityRole={urgent ? 'alert' : undefined} style={[styles.panel, urgent && { backgroundColor: color.alertTint }]}>
      <Icon name={icon} size={24} color={urgent ? color.alert : quiet ? color.muted : colors.school} />
      <View style={styles.fill}>{children}</View>
    </View>
  )
}

export function Photo({ uri, alt, style, contain }: { uri: string | null | undefined; alt?: string; style?: ComponentProps<typeof Image>['style']; contain?: boolean }) {
  if (!uri) return null
  return <Image source={{ uri }} accessibilityLabel={alt || undefined} accessible={Boolean(alt)} contentFit={contain ? 'contain' : 'cover'} style={style ?? styles.photo} />
}

/** What people see when there is nothing to list. */
export function Empty({ icon, title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      {icon ? <Icon name={icon} size={32} color={color.muted} style={{ marginBottom: 12 }} /> : null}
      <Type as="item" style={styles.center}>{title}</Type>
      {text ? <Type as="detail" style={styles.center}>{text}</Type> : null}
      {action ? <View style={{ marginTop: space.s20 }}>{action}</View> : null}
    </View>
  )
}

/** Stands in for a list until something has loaded; null once there is data to draw. */
export function Waiting({ on, missing = 'No Longer Available' }: { on: Pick<Loaded<unknown>, 'data' | 'problem' | 'refresh'>; missing?: string }) {
  const { colors } = useSchool()
  if (on.data) return null
  if (on.problem === 'missing') return <Empty title={missing} text="The school may have taken it down." />
  if (on.problem === 'offline')
    return <Empty icon="cloud-offline-outline" title="You’re Offline" text="Check your signal or Wi-Fi, then try again." action={<Button label="Try Again" onPress={on.refresh} />} />
  // The tabs take over and ask for the new code (app/(tabs)/_layout.tsx).
  if (on.problem === 'code') return <Empty icon="key-outline" title="Your School’s Code Changed" text="Go back to enter the new one." />
  return (
    <View style={styles.empty}>
      <ActivityIndicator accessibilityLabel="Loading" color={colors.school} />
    </View>
  )
}

/** Shown with content that came from the phone's saved copy. */
export function OfflineNote({ from, style }: { from: Loaded<unknown>; style?: StyleProp<ViewStyle> }) {
  if (!from.data || from.problem !== 'offline') return null
  return (
    <View style={style}>
      <Panel quiet icon="cloud-offline-outline">
        <Type as="item">You’re Offline</Type>
        <Type>This is what we saved {savedWhen(from.at)}.</Type>
      </Panel>
    </View>
  )
}

/** Pull down to load again. */
export function usePull(refresh: () => Promise<unknown>, offset = 0) {
  const { colors } = useSchool()
  const [pulling, setPulling] = useState(false)
  return (
    <RefreshControl
      refreshing={pulling}
      tintColor={colors.school}
      colors={[colors.school]}
      progressViewOffset={offset}
      onRefresh={async () => {
        setPulling(true)
        await refresh()
        setPulling(false)
      }}
    />
  )
}

export const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  numbers: { fontVariant: ['tabular-nums'] },
  center: { textAlign: 'center' },
  gutter: { paddingHorizontal: space.s20 },
  stack: { gap: space.s12 },
  section: { paddingHorizontal: space.s20, marginTop: space.s32 },
  button: { minHeight: space.tap, paddingVertical: 11, paddingHorizontal: space.s20, borderWidth: 1, borderRadius: radius.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s8 },
  buttonText: { flexShrink: 1, textAlign: 'center' },
  iconButton: { width: space.tap, height: space.tap, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
  textLink: { minHeight: space.tap, justifyContent: 'center', alignSelf: 'flex-start', marginBottom: -12 },
  filterRow: { flexGrow: 0 },
  filters: { paddingHorizontal: space.s20, gap: space.s8 },
  filterTap: { minHeight: space.tap, justifyContent: 'center' },
  filter: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.s16, borderWidth: 1, borderRadius: radius.full },
  switcher: { flexDirection: 'row', padding: 3, borderRadius: radius.control, backgroundColor: color.soft },
  switch: { flex: 1, minHeight: 42, borderRadius: 8, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  switchOn: { backgroundColor: color.white, borderColor: color.edge },
  search: { minHeight: space.tap, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: color.fieldEdge, borderRadius: radius.control, backgroundColor: color.white },
  searchInput: { flex: 1, minHeight: 44, fontSize: 16, fontFamily: font.regular, color: color.ink, outlineWidth: 0 },
  tap: { marginHorizontal: -space.s20, paddingHorizontal: space.s20 },
  hairline: { borderTopWidth: 1, borderTopColor: color.line },
  row: { minHeight: 60, paddingVertical: space.s12, flexDirection: 'row', alignItems: 'center', gap: space.s16 },
  panel: { flexDirection: 'row', gap: space.s12, padding: space.s16, borderRadius: radius.panel, backgroundColor: color.soft },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.panel },
  empty: { paddingVertical: 40, paddingHorizontal: 24, alignItems: 'center', gap: 2 },
})
