import { NextResponse, type NextRequest } from 'next/server'

// Email signups (flyout) → Inboxroad contact list.
// The Inboxroad API key is secret: it lives only in the INBOXROAD_API_KEY env var
// and never reaches the browser. List IDs are not secret.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const API = 'https://webapi.inboxroad.com/api/v2'
const LISTS: Record<string, string | undefined> = {
  mx: process.env.INBOXROAD_LIST_ID_MX || '593ef454-959a-4623-b51b-bd54eeb552da', // "Bonorapido MX"
}
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export async function POST(req: NextRequest) {
  let body: any = {}
  try { body = await req.json() } catch { return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 }) }

  // Honeypot: real users never fill the hidden "website" field.
  if (body?.website) return NextResponse.json({ ok: true })

  const email = String(body?.email || '').trim().toLowerCase()
  const market = String(body?.market || '').toLowerCase()
  const listId = LISTS[market]
  if (!EMAIL_RE.test(email) || email.length > 150) return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 422 })
  if (!listId) return NextResponse.json({ ok: false, error: 'unknown_market' }, { status: 400 })

  const key = process.env.INBOXROAD_API_KEY
  if (!key) {
    console.error('[subscribe] INBOXROAD_API_KEY is not set')
    return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 500 })
  }

  try {
    const res = await fetch(`${API}/contacts-lists/${listId}/contacts/`, {
      method: 'POST',
      headers: { 'X-API-Key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, status: 'subscribed' }),
      cache: 'no-store',
    })
    if (res.ok) return NextResponse.json({ ok: true })

    const text = await res.text()
    // Already on the list → treat as success (same outcome for the visitor).
    if (res.status === 400 && /already|exist/i.test(text)) return NextResponse.json({ ok: true, existing: true })
    console.error('[subscribe] Inboxroad error', res.status, text.slice(0, 300))
    return NextResponse.json({ ok: false, error: 'upstream', status: res.status }, { status: 502 })
  } catch (err) {
    console.error('[subscribe] request failed', err)
    return NextResponse.json({ ok: false, error: 'network' }, { status: 502 })
  }
}
