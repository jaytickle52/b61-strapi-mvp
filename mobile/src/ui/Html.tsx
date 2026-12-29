import { Image } from 'expo-image'
import { createContext, useContext, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { htmlBlocks, type Block, type Span } from '@/lib/html'
import { open } from '@/lib/open'
import { useSchool } from '@/lib/school'
import { color, font, radius, space } from '@/lib/tokens'
import { Button, Icon, Panel, Type } from './kit'

/** The first button in the body may be the screen's one main button; the rest are white. */
const MainButton = createContext<Block | null>(null)

/** A story, event description or bio. `main`: this screen has no main button of its own. */
export function Html({ html, main }: { html: string | null | undefined; main?: boolean }) {
  const blocks = useMemo(() => (html ? htmlBlocks(html) : []), [html])
  if (!blocks.length) return null
  return (
    <MainButton.Provider value={main ? (blocks.find((b) => b.type === 'button') ?? null) : null}>
      <Blocks blocks={blocks} />
    </MainButton.Provider>
  )
}

function Spans({ spans }: { spans: Span[] }) {
  const { colors } = useSchool()
  return spans.map((s, i) => (
    <Text
      key={i}
      {...(s.href ? { onPress: () => open(s.href!), accessibilityRole: 'link' as const } : {})}
      style={[
        s.bold && { fontFamily: s.italic ? font.semiboldItalic : font.semibold, color: color.ink },
        s.italic && !s.bold && { fontFamily: font.italic },
        (s.underline || s.href || s.strike) && { textDecorationLine: s.strike ? 'line-through' : 'underline' },
        s.href && { color: colors.school },
      ]}
    >
      {s.text}
    </Text>
  ))
}

function BodyImage({ src, alt }: { src: string; alt: string }) {
  const [ratio, setRatio] = useState(16 / 9)
  return (
    <Image
      source={{ uri: src }}
      accessible={Boolean(alt)}
      accessibilityLabel={alt || undefined}
      contentFit="cover"
      onLoad={(e) => e.source.width && e.source.height && setRatio(e.source.width / e.source.height)}
      style={{ width: '100%', aspectRatio: ratio, borderRadius: radius.panel }}
    />
  )
}

function Blocks({ blocks, gap = space.s16 }: { blocks: Block[]; gap?: number }) {
  return (
    <View style={{ gap }}>
      {blocks.map((b, i) => (
        <One key={i} block={b} first={i === 0} />
      ))}
    </View>
  )
}

/** Quote marks around a quote, unless the school typed its own. */
function quoted(blocks: Block[]): Block[] {
  const words = blocks.filter((b): b is Extract<Block, { type: 'text' }> => b.type === 'text' && b.style !== 'cite')
  const all = words.flatMap((b) => b.spans.map((s) => s.text)).join('').trim()
  if (!words.length || /^["\u201c\u2018']/.test(all)) return blocks
  return blocks.map((b) => {
    if (b !== words[0] && b !== words[words.length - 1]) return b
    const spans = [...(b as (typeof words)[number]).spans]
    if (b === words[0]) spans[0] = { ...spans[0], text: `\u201c${spans[0].text.trimStart()}` }
    if (b === words[words.length - 1]) spans[spans.length - 1] = { ...spans[spans.length - 1], text: `${spans[spans.length - 1].text.trimEnd()}\u201d` }
    return { ...b, spans } as Block
  })
}

function One({ block: b, first }: { block: Block; first: boolean }) {
  const { colors } = useSchool()
  const main = useContext(MainButton)
  switch (b.type) {
    case 'text':
      if (b.style === 'h2') return <Type as="section" style={!first && s.heading}><Spans spans={b.spans} /></Type>
      if (b.style === 'h3') return <Type as="item" accessibilityRole="header"><Spans spans={b.spans} /></Type>
      if (b.style === 'emphasis') return <Type as="section" accessibilityRole="none"><Spans spans={b.spans} /></Type>
      if (b.style === 'cite') return <Type as="detail"><Spans spans={b.spans} /></Type>
      return <Type selectable><Spans spans={b.spans} /></Type>
    case 'list':
      return (
        <View style={{ gap: b.kind === 'check' ? space.s12 : space.s8 }}>
          {b.items.map((item, i) => (
            <View key={i} style={[s.item, b.kind === 'check' && { gap: space.s12 }]}>
              {b.kind === 'check' ? (
                <Icon name={item.done ? 'checkbox' : 'square-outline'} size={24} color={colors.school} accessibilityLabel={item.done ? 'Done' : 'To do'} />
              ) : (
                <Type style={s.bullet}>{b.kind === 'number' ? `${i + 1}.` : '\u2022'}</Type>
              )}
              <View style={s.fill}><Blocks blocks={item.blocks} gap={space.s8} /></View>
            </View>
          ))}
        </View>
      )
    case 'quote':
      return (
        <View style={s.quote}>
          {quoted(b.blocks).map((q, i) =>
            q.type === 'text' && q.style !== 'cite' ? (
              <Type key={i} as="section" accessibilityRole="none"><Spans spans={q.spans} /></Type>
            ) : (
              <One key={i} block={q} first={i === 0} />
            ),
          )}
        </View>
      )
    case 'callout':
      return (
        <Panel icon={b.tone === 'celebrate' ? 'star' : 'information-circle'}>
          {b.blocks.map((q, i) =>
            // The panel's title: a first line that is all bold.
            i === 0 && q.type === 'text' && b.blocks.length > 1 && q.spans.every((x) => x.bold) ? (
              <Type key={i} as="item">{q.spans.map((x) => x.text).join('')}</Type>
            ) : (
              <One key={i} block={q} first={i === 0} />
            ),
          )}
        </Panel>
      )
    case 'image':
      return <BodyImage src={b.src} alt={b.alt} />
    case 'button':
      return <Button main={b === main} label={b.label} onPress={() => open(b.href)} />
    case 'table':
      return (
        <ScrollView horizontal>
          <View style={s.table}>
            {b.rows.map((row, i) => (
              <View key={i} style={s.tr}>
                {row.map((cell, j) => (
                  <View key={j} style={s.td}><Type as={cell.header ? 'label' : 'body'}><Spans spans={cell.spans} /></Type></View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      )
    case 'rule':
      return <View style={{ height: 1, backgroundColor: color.line }} />
  }
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  heading: { marginTop: 12 },
  item: { flexDirection: 'row', gap: space.s8 },
  bullet: { minWidth: 20 },
  quote: { gap: space.s4, paddingVertical: space.s4 },
  table: { borderTopWidth: 1, borderColor: color.line },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderColor: color.line },
  td: { width: 150, paddingVertical: 10, paddingRight: space.s16 },
})
