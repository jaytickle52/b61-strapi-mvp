import { Redirect, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { useClasses } from '@/lib/classes'
import { today } from '@/lib/days'
import { useFamily } from '@/lib/family'
import { useSchool } from '@/lib/school'
import { space } from '@/lib/tokens'
import { Homework } from '@/ui/Homework'
import { Empty, Filters, Switcher, Type } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

/** One child's homework, day by day, until each day is over. */
export default function HomeworkScreen() {
  const { child: asked } = useLocalSearchParams<{ child?: string }>()
  const { follow } = useSchool()
  const { ready, signedIn } = useFamily()
  const { feed, trouble } = useClasses()
  const [picked, setPicked] = useState(asked ?? '')
  if (!follow) return <Redirect href="/pick" />
  if (ready && !signedIn) return <Redirect href="/classes" />
  const children = feed?.children ?? []
  const child = children.find((c) => c.id === picked) ?? children[0]
  const homework = feed?.homework?.filter((h) => child?.classes.includes(h.classId)) ?? []
  const className = (id: string) => ((child?.classes.length ?? 0) > 1 ? (feed?.classes.find((c) => c.id === id)?.name ?? null) : null)
  const choosing = { label: 'Which child', value: child?.id ?? '', onChange: setPicked, choices: children.map((c) => ({ value: c.id, label: c.firstName })) }
  return (
    <Detail back="Classes" home="/classes">
      <View style={{ gap: space.s16 }}>
        <Type as="title">Homework</Type>
        {children.length === 2 ? <Switcher {...choosing} /> : children.length > 2 ? <View style={{ marginHorizontal: -space.s20 }}><Filters {...choosing} /></View> : null}
        {!feed ? (
          <Type as="detail">{trouble ? 'Couldn’t load this. Check your signal or Wi-Fi.' : 'Loading…'}</Type>
        ) : homework.length ? (
          <Homework items={homework} className={className} today={today(feed.timezone)} />
        ) : (
          <Empty icon="book-outline" title="Nothing Due" text={child ? `Homework from ${child.firstName}’s teachers shows up here.` : 'Homework from your children’s teachers shows up here.'} />
        )}
      </View>
    </Detail>
  )
}
