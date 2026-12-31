import { useState } from 'react'
import { AccessibilityInfo, Linking, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Classes } from '@/lib/classes'
import { longDay } from '@/lib/days'
import { open } from '@/lib/open'
import { commentCount, postedWhen } from '@/lib/posts'
import { savePhoto, type Saved } from '@/lib/save-photo'
import { useSchool } from '@/lib/school'
import { color, radius, space } from '@/lib/tokens'
import type { ClassFile, ClassPost } from '@/lib/types'
import { Html } from './Html'
import { Icon, IconButton, Problem, Row, styles, Type } from './kit'
import { WriteBox } from './WriteBox'

type Props = { post: ClassPost; by: string; timezone: string; classes: Classes }

/** One post: its photos, a few words, one tap to answer, and comments folded away. */
export function ClassPostView({ post, by, timezone, classes }: Props) {
  const [problem, setProblem] = useState<string | null>(null)
  const photos = post.files.filter((f) => f.photo)
  const papers = post.files.filter((f) => !f.photo)
  return (
    <View style={{ gap: space.s12 }}>
      {photos.length ? <Photos photos={photos} title={post.title} /> : null}
      <View style={{ gap: 2 }}>
        <Type as="item" accessibilityRole="header">{post.title}</Type>
        <Type as="detail">{by}</Type>
        {post.due ? <Type as="label">Homework, due {longDay(post.due)}</Type> : null}
      </View>
      <Html html={post.html} />
      {papers.length ? <View>{papers.map((f, i) => <Row key={f.id} first={i === 0} icon="document-text-outline" label={f.name} onPress={() => open(f.url)} />)}</View> : null}
      <Faces post={post} onPick={async (face) => setProblem(await classes.react(post, face))} />
      {post.commentsOn || post.comments.length ? <Comments {...{ post, timezone, classes, setProblem }} /> : null}
      {problem ? <Problem>{problem}</Problem> : null}
    </View>
  )
}

/** The address changes each time it's read, so a photo is remembered by its id. In memory only: these are children. */
const picture = (f: ClassFile) => ({ source: { uri: f.url, cacheKey: f.id }, cachePolicy: 'memory' as const })

/** One photo, or a row that runs off the edge. A tap shows it whole. */
function Photos({ photos, title }: { photos: ClassFile[]; title: string }) {
  const { width } = useWindowDimensions()
  const [shown, setShown] = useState<number | null>(null)
  const several = photos.length > 1
  const wide = width - space.s20 * 2
  const each = several ? Math.round(wide * 0.86) : wide
  const tile = (f: ClassFile, i: number) => (
    <Pressable key={f.id} accessibilityRole="imagebutton" accessibilityLabel={several ? `Photo ${i + 1} of ${photos.length}, ${title}` : `Photo, ${title}`} onPress={() => setShown(i)}>
      <Image {...picture(f)} contentFit="cover" transition={150} style={[s.photo, { width: each }]} />
    </Pressable>
  )
  return (
    <>
      {several ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={each + space.s8} decelerationRate="fast" style={s.row} contentContainerStyle={s.tiles}>
          {photos.map(tile)}
        </ScrollView>
      ) : (
        tile(photos[0], 0)
      )}
      {shown !== null ? <Viewer photos={photos} start={shown} onClose={() => setShown(null)} /> : null}
    </>
  )
}

const SAVE = {
  ready: { icon: 'download-outline', label: 'Save Photo' },
  saving: { icon: 'download-outline', label: 'Saving…' },
  saved: { icon: 'checkmark', label: 'Saved to Your Photos' },
} as const

function Viewer({ photos, start, onClose }: { photos: ClassFile[]; start: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [at, setAt] = useState(start)
  const [saves, setSaves] = useState<Record<string, 'saving' | Saved>>({})
  const photo = photos[at]
  const state = saves[photo.id]
  const show = SAVE[state === 'saving' || state === 'saved' ? state : 'ready']

  const save = async () => {
    if (state === 'saving' || state === 'saved') return
    setSaves((all) => ({ ...all, [photo.id]: 'saving' }))
    const how = await savePhoto(photo)
    setSaves((all) => ({ ...all, [photo.id]: how }))
    if (how === 'saved') AccessibilityInfo.announceForAccessibility(SAVE.saved.label)
  }

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.viewer}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: start * width, y: 0 }}
          scrollEventThrottle={32}
          onScroll={(e) => setAt(Math.min(photos.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width))))}
        >
          {photos.map((f, i) => (
            <Image key={f.id} {...picture(f)} accessible accessibilityLabel={`Photo ${i + 1} of ${photos.length}`} contentFit="contain" style={{ width, height }} />
          ))}
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[s.close, { top: insets.top + space.s8 }]}>
          <Icon name="close" size={26} color={color.white} />
        </Pressable>
        <View pointerEvents="box-none" style={[s.foot, { bottom: insets.bottom + space.s16 }]}>
          {state === 'failed' ? <Problem>That photo didn’t save. Close it, pull down to refresh Classes, and try again.</Problem> : null}
          {state === 'not-allowed' ? (
            <>
              <Problem>To save photos, allow this app to add them in your phone’s settings.</Problem>
              <Pressable accessibilityRole="button" onPress={() => Linking.openSettings()} style={s.save}>
                <Type as="action" style={{ color: color.white }}>Open Settings</Type>
              </Pressable>
            </>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityState={{ busy: state === 'saving', disabled: state === 'saved' }} onPress={save} style={({ pressed }) => [s.save, pressed && { opacity: 0.7 }]}>
            <Icon name={show.icon} size={20} color={color.white} />
            <Type as="action" style={{ color: color.white }}>{show.label}</Type>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

function Faces({ post, onPick }: { post: ClassPost; onPick: (face: string | null) => void }) {
  const { colors } = useSchool()
  return (
    <View style={s.faces}>
      {post.faces.map((f) => {
        const on = post.mine === f.id
        return (
          <Pressable
            key={f.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={f.count ? `${f.label}, ${f.count}` : f.label}
            onPress={() => onPick(on ? null : f.id)}
            style={({ pressed }) => [s.face, on ? { borderColor: colors.school, backgroundColor: colors.schoolTint } : pressed && { backgroundColor: color.soft }]}
          >
            <Type maxFontSizeMultiplier={1.3} style={s.emoji}>{f.emoji}</Type>
            {f.count ? <Type as="caption" maxFontSizeMultiplier={1.3} style={on && { color: colors.school }}>{f.count}</Type> : null}
          </Pressable>
        )
      })}
    </View>
  )
}

function Comments({ post, timezone, classes, setProblem }: Omit<Props, 'by'> & { setProblem: (p: string | null) => void }) {
  const { colors } = useSchool()
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)

  const run = async (what: () => Promise<string | null>) => {
    if (busy) return false
    setBusy(true)
    const wrong = await what()
    setBusy(false)
    setProblem(wrong)
    return !wrong
  }

  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} onPress={() => setShown(!shown)} style={s.toggle}>
        <Icon name="chatbubble-outline" size={18} color={colors.school} />
        <Type as="action" style={{ color: colors.school }}>{commentCount(post.comments.length)}</Type>
        <Icon name={shown ? 'chevron-up' : 'chevron-down'} size={16} color={colors.school} />
      </Pressable>
      {shown ? (
        <View style={{ gap: space.s16 }}>
          {post.comments.map((c) => (
            <View key={c.id} style={s.comment}>
              <View style={styles.fill}>
                <Type as="label">{c.name}</Type>
                <Type>{c.body}</Type>
                <Type as="caption">{postedWhen(c.at, timezone).replace(/^[ty]/, (x) => x.toUpperCase())}</Type>
              </View>
              {c.mine ? <IconButton icon="trash-outline" label="Remove your comment" onPress={() => run(() => classes.takeBack(post, c.id))} /> : null}
            </View>
          ))}
          {post.commentsOn ? (
            <View style={{ gap: space.s4 }}>
              <WriteBox label="Add a comment" send="Post comment" maxLength={500} onSend={(body) => run(() => classes.comment(post, body))} />
              <Type as="caption">Every family in the class sees your name and comment.</Type>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  photo: { aspectRatio: 16 / 9, borderRadius: radius.panel, backgroundColor: color.soft },
  row: { flexGrow: 0, marginHorizontal: -space.s20 },
  tiles: { paddingHorizontal: space.s20, gap: space.s8 },
  viewer: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', right: space.s12, width: space.tap, height: space.tap, borderRadius: radius.full, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: space.s20, right: space.s20, alignItems: 'center', gap: space.s12 },
  save: { minHeight: space.tap, paddingHorizontal: space.s20, flexDirection: 'row', gap: space.s8, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: 'rgba(0,0,0,0.65)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s8 },
  face: { minWidth: space.tap, minHeight: space.tap, paddingHorizontal: 10, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.edge, borderRadius: radius.full },
  emoji: { fontSize: 20, lineHeight: 26 },
  toggle: { minHeight: space.tap, flexDirection: 'row', alignItems: 'center', gap: space.s8, alignSelf: 'flex-start' },
  comment: { flexDirection: 'row', gap: space.s8 },
})
