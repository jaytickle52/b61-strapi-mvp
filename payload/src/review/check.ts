/** Saves a page's tick. Throws words to show when it didn't save. */
export async function saveCheck(page: number | string, checked: boolean) {
  const res = await fetch('/api/schools/review/check', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page, checked }),
  }).catch(() => null)
  if (res?.ok) return
  const said = await res?.json().catch(() => null)
  throw new Error(said?.message ?? 'That didn’t save. Check your connection and try again.')
}
