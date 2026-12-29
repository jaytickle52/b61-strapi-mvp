import { useLocalSearchParams } from 'expo-router'
import { ScrollView, StyleSheet, View } from 'react-native'
import { plainDate } from '@/lib/days'
import { useSchoolApi } from '@/lib/school'
import type { NewsPost } from '@/lib/types'
import { Html } from '@/ui/Html'
import { OfflineNote, Photo, ShareButton, styles, Type, waiting } from '@/ui/kit'

export default function Post() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const post = useSchoolApi<NewsPost>(`/news/${encodeURIComponent(slug)}`)
  const n = post.data
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <OfflineNote from={post} />
      {!n ? (
        waiting(post, 'This post has been taken down.')
      ) : (
        <>
          <Photo uri={n.photo?.large} alt={n.photo?.alt} style={s.photo} />
          <View style={styles.pad}>
            <View style={{ gap: 6 }}>
              <Type size="title">{n.title}</Type>
              <Type size="small" muted>{[n.date && plainDate(n.date), ...n.categories.map((c) => c.name)].filter(Boolean).join(' · ')}</Type>
            </View>
            {n.html ? <Html html={n.html} /> : n.summary ? <Type>{n.summary}</Type> : null}
            {n.url ? <ShareButton title={n.title} url={n.url} /> : null}
          </View>
        </>
      )}
    </ScrollView>
  )
}

const s = StyleSheet.create({ photo: { width: '100%', aspectRatio: 16 / 9 } })
