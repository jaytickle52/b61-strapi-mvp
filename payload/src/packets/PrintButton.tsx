'use client'
/* Prints the packet (or saves it as a PDF: every phone and computer offers that in its print screen). */
export default function PrintButton() {
  const print = async () => {
    // Photos further down load as you scroll; a print has no scrolling, so fetch them first (5 seconds at most).
    const waiting = Array.from(document.querySelectorAll<HTMLImageElement>('.b61-packet img')).map((img) => {
      img.loading = 'eager'
      return img.decode().catch(() => {})
    })
    await Promise.race([Promise.all(waiting), new Promise((r) => setTimeout(r, 5000))])
    window.print()
  }
  return (
    <button type="button" className="b61-pend__print" onClick={print}>
      Print or save as a PDF
    </button>
  )
}
