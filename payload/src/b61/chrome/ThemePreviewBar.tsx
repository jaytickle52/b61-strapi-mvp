import { THEMES, type ThemeName } from '../lib/style'

const CHOICES: ThemeName[] = ['heritage', 'warm', 'bold']

/**
 * Shown while /next/theme/<name> previews a theme on a demo or preview
 * address: the three Schoolbox themes, the current one marked. There is no
 * "school's own" link: switching the preview off also removed this bar, so
 * a visitor had no way back to the themes (Jay, 23 Dec 2026).
 * /next/theme/off still works for anyone who needs it. Styles in themes.css
 * (.b61-theme-bar).
 */
export default function ThemePreviewBar({ theme }: { theme: ThemeName }) {
  return (
    <nav className="b61-theme-bar" aria-label="Preview a theme">
      <span>Theme:</span>
      {CHOICES.map((t) =>
        t === theme ? (
          <strong key={t} aria-current="true">
            {THEMES[t].label}
          </strong>
        ) : (
          <a key={t} href={`/next/theme/${t}`}>
            {THEMES[t].label}
          </a>
        ),
      )}
    </nav>
  )
}
