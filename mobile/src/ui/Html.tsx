import { Image } from 'expo-image'
import { useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { htmlBlocks, type Block, type Span } from '@/lib/html'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { Button, Icon, Type } from './kit'

/** A news body, event description or bio, drawn with the app's own text. */
export function Html({ html }: { html: string | null | undefined }) {
  const blocks = useMemo(() => (html ? htmlBlocks(html) : []), [html])
  return blocks.length ? <Blocks blocks={blocks} /> : null
}

function Spans({ spans }: { spans: Span[] }) {
  const { colors } = useSchool()
  return spans.map((s, i) => (
    <Text
      key={i}
      {...(s.href ? { onPress: () => open(s.href!), accessibilityRole: 'link' as const } : {})}
      style={[
        s.bold && { fontWeight: '700' },
        s.italic && { fontStyle: 'italic' },
        (s.underline || s.href || s.strike) && { textDecorationLine: s.strike ? 'line-through' : 'underline' },
        s.href && { color: colors.link },
      ]}
    >
      {s.text}
    </Text>
  ))
}

function BodyImage({ src, alt }: { src: string; alt: string }) {
  const [ratio, setRatio] = useState(1.5)
  return (
    <Image
      source={{ uri: src }}
      accessible={Boolean(alt)}
      accessibilityLabel={alt || undefined}
      contentFit="cover"
      onLoad={(e) => e.source.width && e.source.height && setRatio(e.source.width / e.source.height)}
      style={{ width: '100%', aspectRatio: ratio, borderRadius: 10 }}
    />
  )
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <View style={s.stack}>
      {blocks.map((b, i) => (
        <One key={i} block={b} />
      ))}
    </View>
  )
}

function One({ block: b }: { block: Block }) {
  const { colors } = useSchool()
  switch (b.type) {
    case 'text':
      if (b.style === 'h2') return <Type size="heading" style={s.before}><Spans spans={b.spans} /></Type>
      if (b.style === 'h3') return <Type size="item" accessibilityRole="header" style={s.before}><Spans spans={b.spans} /></Type>
      if (b.style === 'emphasis') return <Type style={s.emphasis}><Spans spans={b.spans} /></Type>
      if (b.style === 'cite') return <Type size="small" muted><Spans spans={b.spans} /></Type>
      return <Type selectable><Spans spans={b.spans} /></Type>
    case 'list':
      return (
        <View style={s.list}>
          {b.items.map((item, i) => (
            <View key={i} style={s.item}>
              <View style={s.bullet}>
                {b.kind === 'check' ? (
                  <Icon name={item.done ? 'checkbox' : 'square-outline'} size={20} color={colors.link} accessibilityLabel={item.done ? 'Done' : 'To do'} />
                ) : (
                  <Type>{b.kind === 'number' ? `${i + 1}.` : '•'}</Type>
                )}
              </View>
              <View style={s.fill}><Blocks blocks={item.blocks} /></View>
            </View>
          ))}
        </View>
      )
    case 'quote':
      return <View style={[s.quote, { borderColor: colors.mark }]}><Blocks blocks={b.blocks} /></View>
    case 'callout':
      return (
        <View style={[s.callout, { backgroundColor: colors.card }]}>
          <Icon name={b.tone === 'important' ? 'alert-circle' : b.tone === 'celebrate' ? 'star' : 'information-circle'} size={22} color={colors.link} />
          <View style={s.fill}><Blocks blocks={b.blocks} /></View>
        </View>
      )
    case 'image':
      return <BodyImage src={b.src} alt={b.alt} />
    case 'button':
      return <Button label={b.label} onPress={() => open(b.href)} style={s.left} />
    case 'table':
      return (
        <ScrollView horizontal>
          <View style={{ borderTopWidth: 1, borderColor: colors.line }}>
            {b.rows.map((row, i) => (
              <View key={i} style={[s.tr, { borderColor: colors.line }]}>
                {row.map((cell, j) => (
                  <View key={j} style={s.td}><Type size="small" bold={cell.header}><Spans spans={cell.spans} /></Type></View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      )
    case 'rule':
      return <View style={{ height: 1, backgroundColor: colors.line }} />
  }
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  stack: { gap: 14 },
  before: { marginTop: 8 },
  emphasis: { fontSize: 19, lineHeight: 28 },
  list: { gap: 8 },
  item: { flexDirection: 'row', gap: 8 },
  bullet: { minWidth: 22, paddingTop: 1 },
  quote: { borderLeftWidth: 3, paddingLeft: 16 },
  callout: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 10 },
  left: { alignSelf: 'flex-start' },
  tr: { flexDirection: 'row', borderBottomWidth: 1 },
  td: { width: 150, padding: 10 },
})
