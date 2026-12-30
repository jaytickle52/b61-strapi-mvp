/**
 * The key of a Banner Connect form, from whatever an editor pasted: the form's
 * link, its embed code or the key by itself. Null when there is none in it.
 */
export function connectKey(pasted: unknown): string | null {
  if (typeof pasted !== 'string') return null
  const text = pasted.trim()
  const key = /\/f\/([\w-]+)/.exec(text)?.[1] ?? /data-banner-connect-form=["']([\w-]+)["']/.exec(text)?.[1] ?? text
  return /^[\w-]{16,64}$/.test(key) ? key : null
}
