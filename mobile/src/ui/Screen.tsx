import { useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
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
 * the right, over a page that scrolls. A hairline shows once it has. A
 * `footer` stays at the bottom, and each new `newest` scrolls down to the end.
 */
export function Detail({ back, home, share, footer, newest, children }: { back: string; home: Href; share?: { title: string; url: string } | null; footer?: ReactNode; newest?: number; children: ReactNode }) {
  const { colors } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [scrolled, setScrolled] = useState(false)
  const page = useRef<ComponentRef<typeof ScrollView>>(null)
  useEffect(() => {
    if (!newest) return
    // Once the new line has been laid out.
    const timer = setTimeout(() => page.current?.scrollToEnd({ animated: false }), 60)
    return () => clearTimeout(timer)
  }, [newest])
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
        ref={page}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 2)}
        contentContainerStyle={{ paddingHorizontal: space.s20, paddingBottom: (footer ? 0 : insets.bottom) + space.s32 }}
      >
        {children}
      </ScrollView>
      {footer ? <View style={[s.footer, { paddingBottom: insets.bottom + space.s12 }]}>{footer}</View> : null}
    </View>
  )
}

const s = StyleSheet.create({
  bar: { minHeight: 52, paddingVertical: 2, paddingHorizontal: space.s8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1 },
  footer: { paddingHorizontal: space.s20, paddingTop: space.s12, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.white },
  back: { minHeight: space.tap, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: space.s4, paddingRight: space.s12 },
})
