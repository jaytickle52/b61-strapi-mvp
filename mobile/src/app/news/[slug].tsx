import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { plainDate } from '@/lib/days'
import { gradeList } from '@/lib/follow'
import { useSchoolApi } from '@/lib/school'
import { space } from '@/lib/tokens'
import type { NewsPost } from '@/lib/types'
import { Html } from '@/ui/Html'
import { OfflineNote, Photo, Type, Waiting } from '@/ui/kit'
import { Detail } from '@/ui/Screen'

export default function Post() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const post = useSchoolApi<NewsPost>(`/news/${encodeURIComponent(slug)}`)
  const n = post.data
  return (
    <Detail back="News" home="/home" share={n?.url ? { title: n.title, url: n.url } : null}>
      <Waiting on={post} missing="This Story Was Taken Down" />
      {n ? (
        <View style={{ gap: space.s20, paddingTop: space.s8 }}>
          <OfflineNote from={post} />
          <View style={{ gap: space.s8 }}>
            <Type as="title">{n.title}</Type>
            {n.date || n.grades.length ? <Type as="caption">{[n.date && plainDate(n.date), n.grades.length && `For ${gradeList(n.grades)}`].filter(Boolean).join('. ')}</Type> : null}
          </View>
          <Photo uri={n.photo?.large} alt={n.photo?.alt} />
          {n.html ? <Html main html={n.html} /> : n.summary ? <Type>{n.summary}</Type> : null}
        </View>
      ) : null}
    </Detail>
  )
}
