'use client'
import { Button, useField } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'

/* School settings > Parents: the code families type into the school app. */

type State = { on: boolean; code: string | null; phones: number; canChange: boolean }

export function AppCode() {
  const { value } = useField<any>({ path: 'school' })
  const school = value && typeof value === 'object' ? value.id : value
  const [state, setState] = useState<State | null>(null)
  const [sure, setSure] = useState(false)
  const [note, setNote] = useState('')
  const url = `/api/schools/${school}/app-code`

  const load = useCallback(() => {
    if (!school) return
    fetch(url, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setState)
      .catch(() => setState(null))
  }, [school, url])
  useEffect(load, [load])

  if (!state) return null
  if (!state.on)
    return (
      <div className="field-type">
        <p className="field-label">School app</p>
        <p className="field-description">Not switched on for this school yet. Ask Banner 61 to turn it on.</p>
      </div>
    )

  const copy = () =>
    navigator.clipboard
      .writeText(`Get our school app: install Banner 61 Schools, then enter the code ${state.code}.`)
      .then(() => setNote('Copied. Paste it into an email or text to families.'))
      .catch(() => setNote('Couldn\u2019t copy. Select the code above instead.'))
  const change = async () => {
    setSure(false)
    const r = await fetch(url, { method: 'POST', credentials: 'include' }).catch(() => null)
    setNote(r?.ok ? 'New code made. Send it to families: the old one no longer works.' : 'Couldn\u2019t change it. Try again.')
    load()
  }

  return (
    <div className="field-type">
      <p className="field-label">School app code</p>
      <p style={{ fontSize: '1.75rem', fontWeight: 600, letterSpacing: '0.08em', margin: '0.25rem 0' }}>{state.code}</p>
      <p className="field-description">
        Families type this into the app to open your school. It also shows them parents-only news and events, and the Parent resources below, so share it
        with families and not on the website. {state.phones === 1 ? '1 phone gets' : `${state.phones} phones get`} your urgent alerts.
      </p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <Button type="button" buttonStyle="secondary" size="small" onClick={copy}>Copy a message for families</Button>
        {state.canChange && !sure && <Button type="button" buttonStyle="none" size="small" onClick={() => setSure(true)}>Make a new code</Button>}
      </div>
      {sure && (
        <div role="alert">
          <p>Every family will have to type the new code before the app opens again. Urgent alerts keep working meanwhile. Make a new code?</p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button type="button" size="small" onClick={change}>Make a new code</Button>
            <Button type="button" buttonStyle="secondary" size="small" onClick={() => setSure(false)}>Keep this one</Button>
          </div>
        </div>
      )}
      <p role="status">{note}</p>
    </div>
  )
}
