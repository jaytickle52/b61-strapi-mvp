/* Pieces of the parent's sign-in that need no phone, so tests can run them. */

/** Which school the sign-in is for, and what proves it. */
export type Session = { slug: string; token: string }

export function readSession(saved: string | null): Session | null {
  try {
    const s = JSON.parse(saved ?? 'null')
    return typeof s?.slug === 'string' && typeof s.token === 'string' ? { slug: s.slug, token: s.token } : null
  } catch {
    return null
  }
}

type Item = { kind: 'do' | 'sign' | 'signup'; dueOn: string; children: string[]; mine: string[]; left: number; done: boolean }
const and = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`)

/** The line under something to do: "Ella and Owen. Sign by Friday, January 8" */
export function toDoLine(t: Item, longDay: (day: string) => string) {
  if (t.done) return t.kind === 'signup' ? `You have ${and(t.mine)}` : t.kind === 'sign' ? `Answered for ${and(t.children)}` : 'Done'
  if (t.kind === 'signup') return t.left === 0 ? 'Full' : `${t.left} ${t.left === 1 ? 'spot' : 'spots'} left. Sign up by ${longDay(t.dueOn)}`
  return `${and(t.children)}. ${t.kind === 'sign' ? 'Sign by' : 'Due'} ${longDay(t.dueOn)}`
}

/** "2 things to do" for Home. Sign-ups are an offer, so they aren't counted. */
export function toDoCount(list: Item[]) {
  const n = list.filter((t) => !t.done && t.kind !== 'signup').length
  if (n) return n === 1 ? '1 thing to do' : `${n} things to do`
  return list.some((t) => !t.done && t.left > 0) ? 'A sign-up is open' : 'All caught up'
}
