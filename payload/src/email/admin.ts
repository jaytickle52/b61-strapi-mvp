import escapeHTML from 'escape-html'
import { siteOrigin } from './school'

/*
 * The look of emails about someone's website editor account: invites, new
 * access, password resets and two-factor notices. They match the admin
 * (src/brand/look.scss) because that's where their links lead.
 *
 * Emails about the school itself (form answers, confirmations to families,
 * the test email) keep the school's own look: brandedEmail in ./school.
 *
 * Email apps don't read CSS variables, so the admin's colors are repeated
 * here. Keep them in step with look.scss. Apps that block web fonts (Gmail,
 * Outlook) show their own sans-serif instead of Figtree.
 */

const INK = '#111827'
const PLUM = '#3d3b4c'
const MUTED = '#6b6977'
const MIST = '#f7f8f6'
const LINE = '#e2e5df'
const ACTION = '#265f83'
const FONT = "Figtree,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"

export const emailHeading = (text: string) =>
  `<h1 style="font-family:${FONT};font-size:24px;line-height:1.3;font-weight:500;letter-spacing:-0.01em;color:${INK};margin:0 0 16px">${escapeHTML(text)}</h1>`

/** The admin's blue button. The cell carries the color too, for Outlook. */
export const emailButton = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td bgcolor="${ACTION}" style="background:${ACTION};border-radius:8px"><a href="${escapeHTML(href)}" style="display:inline-block;padding:12px 20px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:8px">${escapeHTML(label)}</a></td></tr></table>`

/** Small print under the main message. Takes HTML. */
export const emailNote = (html: string) =>
  `<p style="font-size:14px;line-height:1.5;color:${MUTED};margin:0 0 16px">${html}</p>`

/** An email address in bold. Linked here so email apps don't turn it blue. */
export const emailAddress = (address: string) =>
  `<a href="mailto:${escapeHTML(address)}" style="color:${INK};font-weight:600;text-decoration:none">${escapeHTML(address)}</a>`

/** Wraps body HTML in the admin's look. */
export function adminEmail(schoolName: string, bodyHtml: string) {
  const origin = siteOrigin()
  // The red mark reads on light and dark; the full logo's dark letters don't.
  const mark = origin
    ? `<td style="padding-right:10px"><img src="${escapeHTML(origin)}/b61-icon.png" alt="" width="28" height="28" style="display:block;border:0"></td>`
    : ''
  const fontFace = origin
    ? `<style>@font-face{font-family:Figtree;src:url('${escapeHTML(origin)}/fonts/figtree.woff2') format('woff2');font-weight:300 900;font-style:normal}</style>`
    : ''
  const footer = schoolName === 'Banner 61' ? 'Banner 61' : `${escapeHTML(schoolName)} website, by Banner 61`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">${fontFace}</head><body style="margin:0;padding:0;background:${MIST}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${MIST}" style="background:${MIST}"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 16px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${mark}<td style="font-family:${FONT};font-size:15px;line-height:28px;color:${MUTED}"><strong style="font-weight:600;color:${INK}">Banner 61</strong>&nbsp; School website editor</td></tr></table></td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid ${LINE};border-radius:12px;padding:32px 28px 16px;font-family:${FONT};font-size:16px;line-height:1.6;color:${PLUM}">${bodyHtml}</td></tr>
<tr><td style="padding:16px 4px 0;font-family:${FONT};font-size:13px;line-height:1.5;color:${MUTED}">${footer}</td></tr>
</table>
</td></tr></table></body></html>`
}
