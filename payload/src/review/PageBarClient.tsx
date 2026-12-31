'use client'
import { Link, toast, useFormModified, useLivePreviewContext } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { saveCheck } from './check'

export function PageBarClient({ page, checked }: { page: number | string; checked: boolean }) {
  const router = useRouter()
  const modified = useFormModified()
  const { isLivePreviewEnabled, isLivePreviewing, setIsLivePreviewing } = useLivePreviewContext()
  const [busy, setBusy] = useState(false)
  const unsaved = useRef(modified)
  unsaved.current = modified

  // Editing means clicking on the page, so open it beside the form (there's no room on a phone).
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current || !isLivePreviewEnabled) return
    opened.current = true
    if (!isLivePreviewing && window.innerWidth > 1024) setIsLivePreviewing(true)
  }, [isLivePreviewEnabled, isLivePreviewing, setIsLivePreviewing])

  const good = async () => {
    setBusy(true)
    try {
      // Let the last few words typed finish saving first.
      for (let i = 0; i < 30 && unsaved.current; i++) await new Promise((r) => setTimeout(r, 100))
      if (unsaved.current) throw new Error('Your last change is still saving. Try again in a moment.')
      await saveCheck(page, true)
      router.push('/admin')
      router.refresh()
    } catch (e: any) {
      toast.error(e.message)
      setBusy(false)
    }
  }

  return (
    <div className="b61-review-bar">
      <Link href="/admin" className="b61-review-bar__back" prefetch={false}>
        Back to your review
      </Link>
      <div className="b61-review-bar__row">
        <span>{checked ? 'You’ve ticked this page. ' : ''}Your changes are saved as a draft.</span>
        <button type="button" onClick={() => void good()} disabled={busy}>
          {busy ? 'Saving…' : 'This page looks good'}
        </button>
      </div>
      <p>
        {isLivePreviewing ? (
          <>
            <strong>To change something,</strong> click it on the page beside this. The box to edit it opens here.
          </>
        ) : (
          <>
            <strong>To change something,</strong> open its section below. The words and photos are inside.
          </>
        )}
      </p>
    </div>
  )
}
