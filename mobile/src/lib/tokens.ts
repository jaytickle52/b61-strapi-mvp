/*
 * The School App Design System's values (https://claude.ai/artifact/1stkAcuzY2AR972ZiL5wxX,
 * project/tokens.json). Names match, so a change there is a change here.
 */
export const color = {
  white: '#ffffff',
  /** Notices, notes, initials, the switcher's track. Never holds another panel. */
  soft: '#f2f3f0',
  /** Hairlines between rows. */
  line: '#e2e5df',
  /** Outline of white buttons and filters. */
  edge: '#d3d7cf',
  /** Outline of text fields. */
  fieldEdge: '#83868f',
  ink: '#111827',
  text: '#3d404b',
  muted: '#62656f',
  /** Urgent school news and errors only. */
  alert: '#b3261e',
  alertTint: '#fbe4e2',
} as const

export const space = { s4: 4, s8: 8, s12: 12, s16: 16, s20: 20, s32: 32, tap: 48, tabBar: 60 } as const
export const radius = { control: 10, panel: 14, full: 999 } as const

export const font = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  italic: 'Figtree_400Regular_Italic',
  semiboldItalic: 'Figtree_600SemiBold_Italic',
} as const

export const type = {
  title: { fontSize: 28, lineHeight: 34, fontFamily: font.medium, letterSpacing: -0.56, color: color.ink },
  section: { fontSize: 20, lineHeight: 28, fontFamily: font.medium, letterSpacing: -0.2, color: color.ink },
  item: { fontSize: 17, lineHeight: 24, fontFamily: font.semibold, color: color.ink },
  body: { fontSize: 16, lineHeight: 24, fontFamily: font.regular, color: color.text },
  action: { fontSize: 16, lineHeight: 24, fontFamily: font.semibold, color: color.ink },
  label: { fontSize: 16, lineHeight: 24, fontFamily: font.medium, color: color.ink },
  detail: { fontSize: 15, lineHeight: 20, fontFamily: font.regular, color: color.muted },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: font.medium, color: color.muted },
} as const
