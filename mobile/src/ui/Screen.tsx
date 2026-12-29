import { useRouter, type Href } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSchool } from '@/lib/school'
import { color, space } from '@/lib/tokens'
import { Icon, IconButton, Type } from './kit'

/** A tab's first screen: no bar, just its name. */
export function ScreenTitle({ children }: { children: string }) {
  return <Type as="title" style={{ padding: space.s20, paddingVertical: space.s16 }}>{children}</Type>
}

/**
 * An event, story or person: a bar that says where Back goes, with Share at
 * the right, over a page that scrolls. A hairline shows once it has.
 */
export function Detail({ back, home, share, children }: { back: string; home: Href; share?: { title: string; url: string } | null; children: ReactNode }) {
  const { colors } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [scrolled, setScrolled] = useState(false)
  return (
    <View style={{ flex: 1, backgroundColor: color.white, paddingTop: insets.top }}>
      <View style={[s.bar, { borderBottomColor: scrolled ? color.line : 'transparent' }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Back to ${back}`} onPress={() => (router.canGoBack() ? router.back() : router.replace(home))} style={s.back}>
          <Icon name="chevron-back" size={24} color={colors.school} />
          <Type as="action" style={{ color: colors.school }}>{back}</Type>
        </Pressable>
        {share ? <IconButton icon="share-outline" label="Share" onPress={() => Share.share({ title: share.title, message: `${share.title}\n${share.url}` }).catch(() => {})} /> : null}
      </View>
      <ScrollView
        scrollEventThrottle={32}
        onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 2)}
        contentContainerStyle={{ paddingHorizontal: space.s20, paddingBottom: insets.bottom + space.s32 }}
      >
        {children}
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  bar: { minHeight: 52, paddingVertical: 2, paddingHorizontal: space.s8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1 },
  back: { minHeight: space.tap, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: space.s4, paddingRight: space.s12 },
})
