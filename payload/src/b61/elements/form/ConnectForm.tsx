'use client'
import { useEffect, useRef, useState } from 'react'

/*
 * A Banner Connect form in a frame, doing what its own embed.js does. That
 * script only looks for forms when a page first loads, and visitors here move
 * between pages without loading them again.
 *
 * The key is in the page's HTML, which is how Banner Connect's nightly check
 * sees that the form is still here.
 */
export default function ConnectForm({ origin, formKey }: { origin: string; formKey: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [src, setSrc] = useState<string>()
  const [height, setHeight] = useState(900)

  useEffect(() => {
    const q = new URLSearchParams({ embed: '1' })
    // The editor's preview isn't a visitor. The address goes without its query, which can hold details about one.
    if (window.parent === window) q.set('page', location.origin + location.pathname)
    const via = new URLSearchParams(location.search).get('via')
    if (via) q.set('via', via)
    setSrc(`${origin}/f/${encodeURIComponent(formKey)}?${q}`)

    const heard = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.origin !== origin || e.data?.type !== 'banner-connect:height') return
      const h = Number(e.data.height)
      if (h > 0) setHeight(Math.min(Math.ceil(h) + 8, 6000))
    }
    window.addEventListener('message', heard)
    return () => window.removeEventListener('message', heard)
  }, [origin, formKey])

  const loads = useRef(0)
  return (
    <div data-banner-connect-form={formKey} data-ready="1">
      {src && (
        <iframe
          ref={frame}
          src={src}
          title="Form"
          style={{ display: 'block', width: '100%', height, border: 0 }}
          // After sending, the thank-you is much shorter than the form was: bring it into view.
          onLoad={() => loads.current++ > 0 && frame.current?.scrollIntoView({ block: 'nearest' })}
        />
      )}
      <noscript>
        <a href={`${origin}/f/${formKey}`}>Open the form</a>
      </noscript>
    </div>
  )
}
