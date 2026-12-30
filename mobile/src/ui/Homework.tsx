import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { open } from '@/lib/open'
import { dueWhen } from '@/lib/posts'
import { color, radius, space } from '@/lib/tokens'
import type { Homework as Item } from '@/lib/types'
import { Html } from './Html'
import { Icon, Row, styles, Type } from './kit'

/** What's still due for one child, soonest first. A tap shows the rest of it. */
export function Homework({ items, className, today }: { items: Item[]; /** The class's name, where the child has more than one. */ className: (id: string) => string | null; today: string }) {
  return (
    <View style={s.box}>
      <Type as="section">Homework</Type>
      {items.map((h, i) => (
        <One key={h.id} item={h} first={i === 0} detail={[`Due ${dueWhen(h.due, today)}`, className(h.classId)].filter(Boolean).join(', ')} />
      ))}
    </View>
  )
}

function One({ item, first, detail }: { item: Item; first: boolean; detail: string }) {
  const [shown, setShown] = useState(false)
  const more = Boolean(item.html || item.files.length)
  return (
    <View style={!first && s.line}>
      <Pressable accessibilityRole={more ? 'button' : undefined} accessibilityState={more ? { expanded: shown } : undefined} disabled={!more} onPress={() => setShown(!shown)} style={s.row}>
        <View style={styles.fill}>
          <Type as="label">{item.title}</Type>
          <Type as="detail">{detail}</Type>
        </View>
        {more ? <Icon name={shown ? 'chevron-up' : 'chevron-down'} size={18} color={color.muted} /> : null}
      </Pressable>
      {shown ? (
        <View style={s.rest}>
          <Html html={item.html} />
          {item.files.map((f, i) => <Row key={f.id} first={i === 0} icon={f.photo ? 'image-outline' : 'document-text-outline'} label={f.photo ? 'See the photo' : f.name} onPress={() => open(f.url)} />)}
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  box: { backgroundColor: color.soft, borderRadius: radius.panel, paddingHorizontal: space.s16, paddingTop: space.s16, paddingBottom: space.s4 },
  line: { borderTopWidth: 1, borderTopColor: color.edge },
  row: { minHeight: space.tap, paddingVertical: space.s12, flexDirection: 'row', alignItems: 'center', gap: space.s12 },
  rest: { paddingBottom: space.s12 },
})
