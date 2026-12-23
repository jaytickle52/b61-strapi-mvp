'use client'
import { Button, useDocumentInfo } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'

type Row = { collection: string; kind: string; id: number | string; label: string; isNew: boolean; bracketed: boolean }
type List = { items: Row[]; ready: number; code: string }
type Result = { published: Row[]; failed: (Row & { error: string })[]; heldBack: Row[] }

/** School page sidebar: publish every draft at this school, for launch. */
export function PublishAllPanel() {
  const { id } = useDocumentInfo()
  const [list, setList] = useState<List | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [open, setOpen] = useState(false)

  const load = useCallback(() => {
    if (!id) return
    fetch(`/api/schools/${id}/unpublished`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => (d.items ? setList(d) : setMessage(d.message ?? 'Could not check.')))
      .catch(() => setMessage('Could not check.'))
  }, [id])
  useEffect(load, [load])

  if (!id) return null
  const held = list?.items.filter((i) => i.bracketed) ?? []

  const publish = async () => {
    if (!list || !list.ready) return
    if (!window.confirm(`Publish ${list.ready} item${list.ready === 1 ? '' : 's'} at this school? Visitors see them straight away.`)) return
    setBusy(true)
    setMessage(null)
    try {
      const r = await fetch(`/api/schools/${id}/publish-all`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: list.code }),
      })
      const d = await r.json()
      if (!r.ok) setMessage(d.message ?? 'Nothing was published.')
      else setResult(d)
    } catch {
      setMessage('Could not reach the server. Nothing was published.')
    } finally {
      setBusy(false)
      load()
    }
  }

  return (
    <div className="field-type b61-publish-all" style={{ marginBottom: 24 }}>
      <div className="field-label">Publish all</div>
      {!list ? (
        <p className="field-description">{message ?? 'Checking…'}</p>
      ) : list.items.length === 0 && !result ? (
        <p className="field-description">Everything at this school is published.</p>
      ) : (
        <>
          {list.items.length > 0 && (
            <p className="field-description">
              {list.items.length} item{list.items.length === 1 ? ' has' : 's have'} unpublished changes.
              {held.length > 0 && ` ${held.length} still ${held.length === 1 ? 'has' : 'have'} [bracketed] notes and will be held back.`}
            </p>
          )}
          {list.items.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }}
            >
              {open ? 'Hide the list' : 'Show the list'}
            </button>
          )}
          {open && (
            <ul style={{ margin: '8px 0', paddingLeft: 18, fontSize: 13 }}>
              {list.items.map((i) => (
                <li key={`${i.collection}-${i.id}`}>
                  <a href={`/admin/collections/${i.collection}/${i.id}`}>
                    {i.kind}: {i.label}
                  </a>{' '}
                  ({i.isNew ? 'new' : 'changes'}){i.bracketed ? ', has [bracketed] notes' : ''}
                </li>
              ))}
            </ul>
          )}
          {list.ready > 0 && (
            <Button buttonStyle="secondary" size="small" disabled={busy} onClick={publish}>
              {busy ? 'Publishing…' : `Publish ${list.ready} item${list.ready === 1 ? '' : 's'}`}
            </Button>
          )}
          {message && (
            <p className="field-description" role="alert">
              {message}
            </p>
          )}
          {result && (
            <p className="field-description" role="status">
              Published {result.published.length}.
              {result.heldBack.length > 0 && ` Held back ${result.heldBack.length} with [bracketed] notes.`}
              {result.failed.length > 0 && ` Couldn't publish: ${result.failed.map((f) => `${f.label} (${f.error})`).join('; ')}.`}
            </p>
          )}
        </>
      )}
    </div>
  )
}
