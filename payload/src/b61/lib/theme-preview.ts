import { cookies } from 'next/headers'
import { currentSchool } from '@/lib/data'
import { THEMES, type ThemeName } from './style'

export const THEME_PREVIEW_COOKIE = 'b61-theme-preview'

/**
 * The theme picked with /next/theme/<name>, when the page is on a demo or
 * preview address (`hidden` = hiddenFromSearch()). Never on a school's own
 * domain: visitors there always get the school's real theme.
 *
 * Never for a Schoolbox school either, from Setup on: it has chosen its look.
 * The cookie from opening the examples lasts a day, and it used to follow the
 * school's leader to their own review link, which then showed the theme picker
 * and could show the wrong theme (Jay, 23 Dec 2026).
 */
export async function themePreview(hidden: boolean): Promise<ThemeName | null> {
  if (!hidden) return null
  const name = (await cookies()).get(THEME_PREVIEW_COOKIE)?.value
  if (!name || !(name in THEMES)) return null
  return ((await currentSchool()) as any)?.setupStage ? null : (name as ThemeName)
}

/** School settings as they would be with that theme: its style and its fonts. The school's own dials are dropped. */
export function withTheme<T extends Record<string, any>>(settings: T, theme: ThemeName | null): T {
  if (!theme) return settings
  return { ...settings, ...(THEMES[theme].fonts ?? {}), style: { theme } }
}
