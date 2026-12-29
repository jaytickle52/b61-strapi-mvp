import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WrongCode } from '@/lib/api'
import { showCode, tidyCode } from '@/lib/follow'
import { canAlert } from '@/lib/push'
import { useSchool } from '@/lib/school'
import { color, font, radius, space } from '@/lib/tokens'
import { Button, Icon, IconButton, Type } from '@/ui/kit'

const WRONG = 'That code didn’t work. Check it against the message from your school.'
const OFFLINE = 'Couldn’t connect. Check your signal or Wi-Fi, then try again.'

/** First launch, and Change School: the code the school gave its families. There is no list to choose from. */
export default function Pick() {
  const { enter, follow, config, colors } = useSchool()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const from = useLocalSearchParams<{ code?: string }>().code
  // Kept as typed: adding the dash while someone types doubles letters on some Android keyboards.
  const [typed, setTyped] = useState(showCode(tidyCode(from ?? '')))
  const code = tidyCode(typed)
  const [state, setState] = useState<'idle' | 'opening' | string>('idle')
  const [focused, setFocused] = useState(false)
  const back = Boolean(follow && config.data) && router.canGoBack()
  const problem = state !== 'idle' && state !== 'opening' ? state : null
  const full = code.length === 8

  const open = async () => {
    if (!full || state === 'opening') return
    setState('opening')
    try {
      const school = await enter(code)
      setState('idle')
      // Back to the tabs already open, when changing school; otherwise opens them.
      router.dismissTo('/home')
      const same = follow?.slug === school.slug
      if (!same && school.grades.length) router.push('/grades?first=1')
      else if (!same && canAlert && !follow?.alerts) router.push('/alerts?first=1')
    } catch (e) {
      setState(e instanceof WrongCode ? WRONG : OFFLINE)
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.white }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + (back ? 2 : space.s32), paddingBottom: insets.bottom + space.s32 }}>
        {back ? (
          <View style={{ paddingHorizontal: space.s8 }}>
            <IconButton icon="close" label="Keep my school" onPress={() => router.back()} />
          </View>
        ) : null}
        <View style={s.body}>
          <View style={{ gap: space.s4 }}>
            <Type as="title">Enter Your School’s Code</Type>
            <Type>Your school sends it to families. It has 8 letters and numbers.</Type>
          </View>
          <View style={{ gap: space.s8 }}>
            <TextInput
              value={typed}
              onChangeText={(t) => {
                setTyped(t)
                if (problem) setState('idle')
              }}
              onSubmitEditing={open}
              onFocus={() => setFocused(true)}
              onBlur={() => {
                setFocused(false)
                setTyped(showCode(code))
              }}
              placeholder="XXXX-XXXX"
              placeholderTextColor={color.muted}
              accessibilityLabel="School code"
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              returnKeyType="go"
              style={[s.field, problem ? { borderColor: color.alert } : focused && { borderColor: colors.school }, (focused || problem) && { borderWidth: 2, paddingHorizontal: 15 }]}
            />
            {problem ? (
              <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.problem}>
                <Icon name="alert-circle" size={20} color={color.alert} />
                <Type style={{ flex: 1, color: color.alert }}>{problem}</Type>
              </View>
            ) : null}
          </View>
          <Button main disabled={!full || state === 'opening'} label={state === 'opening' ? 'Opening…' : 'Open My School'} onPress={open} />
          <Type as="detail">No code? Ask the school office for it.</Type>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  body: { paddingHorizontal: space.s20, gap: space.s20 },
  field: { minHeight: 60, paddingHorizontal: 16, borderWidth: 1, borderColor: color.fieldEdge, borderRadius: radius.control, fontSize: 24, letterSpacing: 2, fontFamily: font.semibold, color: color.ink, outlineWidth: 0 },
  problem: { flexDirection: 'row', gap: space.s8 },
})
