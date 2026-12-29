import { randomInt } from 'node:crypto'

/*
 * A school's app code: what families type to open their school in the app.
 * Random (30^8, about 650 billion) and nothing to do with the school's name,
 * so it can't be guessed. It is shared by everyone at the school, so it shows
 * someone was given it, not who they are. It can be changed at any time;
 * unlike the Shared school ID, nothing else is built on it.
 */
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789' // no 0/O, 1/I/L, U/V mix-ups
export const CODE = new RegExp(`^[${LETTERS}]{8}$`)

export const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
/** However it was typed: "k7qm-3xvp " → K7QM3XVP */
export const tidyCode = (v: unknown) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
export const showCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`
