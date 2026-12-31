import { StyleSheet, View } from 'react-native'
import { color, space } from '@/lib/tokens'
import { Icon, styles, Type, type IconName } from './kit'

/** When, where or who, at the top of an event. */
export function Fact({ icon, lines }: { icon: IconName; lines: string[] }) {
  return (
    <View style={s.fact}>
      <Icon name={icon} size={24} color={color.muted} />
      <View style={styles.fill}>
        {lines.map((l) => <Type key={l} style={{ color: color.ink }}>{l}</Type>)}
      </View>
    </View>
  )
}

const s = StyleSheet.create({ fact: { flexDirection: 'row', gap: space.s12 } })
