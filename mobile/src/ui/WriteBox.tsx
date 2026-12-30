import { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { useSchool } from '@/lib/school'
import { color, font, radius, space } from '@/lib/tokens'
import { Icon } from './kit'

/** A growing text box with Send at its end. What was typed stays until `onSend` says it went through. */
export function WriteBox({ label, send, maxLength, onSend }: { label: string; /** What Send is called for a screen reader. */ send: string; maxLength: number; onSend: (body: string) => Promise<boolean> }) {
  const { colors } = useSchool()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [focused, setFocused] = useState(false)
  const body = text.trim()
  const off = !body || busy
  const go = async () => {
    if (off) return
    setBusy(true)
    const sent = await onSend(body)
    setBusy(false)
    if (sent) setText('')
  }
  return (
    <View style={[s.box, focused && { borderColor: colors.school }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        editable={!busy}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        multiline
        maxLength={maxLength}
        placeholder={label}
        placeholderTextColor={color.muted}
        accessibilityLabel={label}
        style={s.input}
      />
      <Pressable accessibilityRole="button" accessibilityLabel={send} accessibilityState={{ disabled: off }} disabled={off} onPress={go} style={s.send}>
        <Icon name="arrow-up-circle" size={32} color={off ? color.edge : colors.school} />
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  box: { minHeight: 52, flexDirection: 'row', alignItems: 'flex-end', borderWidth: 1, borderColor: color.fieldEdge, borderRadius: radius.control, backgroundColor: color.white },
  input: { flex: 1, minHeight: 50, maxHeight: 140, paddingHorizontal: 16, paddingVertical: 13, fontSize: 16, lineHeight: 22, fontFamily: font.regular, color: color.ink, outlineWidth: 0 },
  send: { width: space.tap, height: 50, alignItems: 'center', justifyContent: 'center' },
})
