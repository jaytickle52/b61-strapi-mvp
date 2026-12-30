import { useState } from 'react'
import { View } from 'react-native'
import { useFamily, type Trouble } from '@/lib/family'
import { space } from '@/lib/tokens'
import { Button, Field, Panel, Problem, TextLink, Type } from './kit'

const SAY: Record<Trouble, string> = {
  offline: 'Couldn’t connect. Check your signal or Wi-Fi, then try again.',
  off: 'Your school hasn’t turned this on yet.',
  too_many: 'That’s a lot of codes. Wait an hour, then try again.',
  email: 'Check the email address.',
  wrong_code: 'That code didn’t work. Check the newest email, or get a new code.',
}

/** A parent signs in once, with a code sent to the email the school has for them. */
export function SignIn({ intro }: { intro: string }) {
  const { sendCode, signIn } = useFamily()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [emailOff, setEmailOff] = useState(false)
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const address = email.trim()
  const digits = code.replace(/\D/g, '')

  const send = async () => {
    if (busy || !address) return
    setBusy(true)
    const r = await sendCode(address)
    setBusy(false)
    setTrouble(r.trouble)
    if (r.trouble) return
    setEmailOff(r.emailOff)
    setCode('')
    setSent(address)
  }
  const enter = async () => {
    if (busy || digits.length !== 6) return
    setBusy(true)
    const wrong = await signIn(sent!, digits)
    // Signed in: this form is gone.
    if (wrong) {
      setBusy(false)
      setTrouble(wrong)
    }
  }
  const problem = trouble ? <Problem>{SAY[trouble]}</Problem> : null

  if (sent)
    return (
      <>
        <Type>If the school has {sent} on file, a code is on its way. It can take a minute, and may be in your spam folder.</Type>
        {emailOff ? (
          <Panel quiet icon="information-circle-outline">
            <Type as="item">Email Is in Test Mode</Type>
            <Type>This school isn’t sending email yet, so no code will arrive.</Type>
          </Panel>
        ) : null}
        <View style={{ gap: space.s8 }}>
          <Field label="6-digit code" value={code} onChange={(t) => { setCode(t); setTrouble(null) }} onSubmit={enter} kind="code" bad={Boolean(trouble)} />
          {problem}
        </View>
        <Button main disabled={busy || digits.length !== 6} label={busy ? 'One Moment…' : 'Sign In'} onPress={enter} />
        <TextLink label="Use a Different Email or Get a New Code" onPress={() => { setSent(null); setTrouble(null) }} />
      </>
    )
  return (
    <>
      <Type>{intro} Enter the email your school has for you, and we’ll send you a code.</Type>
      <View style={{ gap: space.s8 }}>
        <Field label="Your email" value={email} onChange={(t) => { setEmail(t); setTrouble(null) }} onSubmit={send} kind="email" bad={Boolean(trouble)} />
        {problem}
      </View>
      <Button main disabled={busy || !address} label={busy ? 'One Moment…' : 'Email Me a Code'} onPress={send} />
    </>
  )
}
