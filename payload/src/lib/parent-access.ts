import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'
import { currentSchool, getParentPassword } from './data'

/*
 * Stand-in for real parent logins: one shared password per school, set in
 * School settings > Parents. The cookie is tied to the school and its password,
 * so changing the password signs everyone out.
 */
export const PARENT_COOKIE = 'parent_access'

export async function parentAccessKey() {
  const [school, password] = await Promise.all([currentSchool(), getParentPassword()])
  return createHash('sha256').update(`b61:${school?.id ?? ''}:${password ?? ''}`).digest('hex')
}

export async function parentSignedIn() {
  return Boolean(await getParentPassword()) && (await cookies()).get(PARENT_COOKIE)?.value === (await parentAccessKey())
}
