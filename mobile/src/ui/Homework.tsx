import { StyleSheet, View } from 'react-native'
import { longDay } from '@/lib/days'
import { open } from '@/lib/open'
import { dueByDay, dueWhen } from '@/lib/posts'
import { color, radius, space } from '@/lib/tokens'
import type { Homework as Item } from '@/lib/types'
import { Html } from './Html'
import { Row, Type } from './kit'

/** Everything still due for one child, a panel for each day. */
export function Homework({ items, className, today }: { items: Item[]; /** The class's name, where the child has more than one. */ className: (id: string) => string | null; today: string }) {
  return (
    <View style={{ gap: space.s16 }}>
      {dueByDay(items).map(({ day, items: due }) => {
        const when = dueWhen(day, today)
        const near = when === 'today' || when === 'tomorrow'
        return (
          <View key={day} style={s.day}>
            <View>
              <Type as="section" accessibilityRole="header">{near ? `Due ${when.replace(/^t/, 'T')}` : longDay(day)}</Type>
              {near ? <Type as="detail">{longDay(day)}</Type> : null}
            </View>
            {due.map((h) => {
              const name = className(h.classId)
              return (
                <View key={h.id} style={{ gap: space.s4 }}>
                  {name ? <Type as="label">{name}</Type> : null}
                  {h.sheet ? null : <Type as="item">{h.title}</Type>}
                  <Html html={h.html} />
                  {h.files.map((f, i) => <Row key={f.id} first={i === 0} icon={f.photo ? 'image-outline' : 'document-text-outline'} label={f.photo ? 'See the photo' : f.name} onPress={() => open(f.url)} />)}
                </View>
              )
            })}
          </View>
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  day: { backgroundColor: color.soft, borderRadius: radius.panel, padding: space.s16, gap: space.s12 },
})
