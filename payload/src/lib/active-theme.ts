import { cache } from 'react'
import { themeOf, type ThemeName } from '@/b61/lib/style'
import { themePreview } from '@/b61/lib/theme-preview'
import { getSettings, hiddenFromSearch } from './data'

/** The theme this page is drawn in: the one being previewed (/next/theme/<name>), else the school's own. */
export const activeTheme = cache(async (): Promise<ThemeName> => {
  const [settings, hidden] = await Promise.all([getSettings(), hiddenFromSearch()])
  return (await themePreview(hidden)) ?? themeOf(settings)
})
