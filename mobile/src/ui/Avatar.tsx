import { StyleSheet, Text, View } from 'react-native'
import { useSchool } from '@/lib/school'
import type { Person } from '@/lib/types'
import { Photo } from './kit'

const TITLES = /^(mr|mrs|ms|miss|dr|rev|pastor|coach)\.?\s+/i

/** "Dr. Hannah Lewis" → HL */
export const initials = (name: string) => {
  const words = name.replace(TITLES, '').split(/\s+/).filter(Boolean)
  return [words[0], words.length > 1 ? words[words.length - 1] : ''].map((w) => w?.[0] ?? '').join('').toUpperCase()
}

export function Avatar({ person, size }: { person: Pick<Person, 'name' | 'photo'>; size: number }) {
  const { colors } = useSchool()
  const shape = { width: size, height: size, borderRadius: size / 2 }
  if (person.photo) return <Photo uri={size > 80 ? person.photo.medium : person.photo.small} style={shape} />
  return (
    <View accessible={false} style={[shape, s.none, { backgroundColor: colors.card }]}>
      <Text maxFontSizeMultiplier={1} style={{ color: colors.text, fontWeight: '600', fontSize: size * 0.34 }}>{initials(person.name)}</Text>
    </View>
  )
}

const s = StyleSheet.create({ none: { alignItems: 'center', justifyContent: 'center' } })
