'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

// ── Copy (edit freely) ──────────────────────────────────────────────────────
const KICKER = '🎁 Regalo de bienvenida'
const HEADLINE_BIG = '200 GIROS GRATIS'
const HEADLINE_SUB = 'sin depósito · sin tarjeta'
const PERKS = ['100% gratis', 'Casinos verificados', 'En 30 segundos']
const CTA = '¡Quiero mis 200 giros gratis!'
const SUCCESS_TITLE = '¡Tus giros van en camino! 🎉'
const SUCCESS_TEXT = 'Revisa tu correo: te enviamos cómo reclamar tus giros gratis.'
const CONSENT = '+18 | Al suscribirte aceptas nuestros términos y la política de privacidad. Puedes darte de baja cuando quieras.'

const DELAY_MS = 15000
const DISMISS_KEY = 'br-email-dismissed'
const SUBSCRIBED_KEY = 'br-email-subscribed'
type Status = 'idle' | 'loading' | 'success' | 'error'

export function EmailFlyout({ market }: { market: 'mx' }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [honeypot, setHoneypot] = useState('')

  useEffect(() => {
    try {
      if (localStorage.getItem(SUBSCRIBED_KEY)) return
      if (sessionStorage.getItem(DISMISS_KEY)) return
    } catch { /* storage blocked — still show */ }
    const t = setTimeout(() => setOpen(true), DELAY_MS)
    return () => clearTimeout(t)
  }, [])

  if (!open || pathname?.startsWith('/studio')) return null

  const close = () => {
    setOpen(false)
    try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* ignore */ }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'loading') return
    const value = email.trim()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      setStatus('error'); setErrorMsg('Escribe un correo electrónico válido.')
      return
    }
    setStatus('loading'); setErrorMsg('')
    try {
      const res = await fetch('/api/subscribe/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value, market, website: honeypot }),
      })
      if (res.ok) {
        setStatus('success')
        try { localStorage.setItem(SUBSCRIBED_KEY, '1') } catch { /* ignore */ }
      } else {
        setStatus('error'); setErrorMsg('Algo salió mal. Inténtalo de nuevo en un momento.')
      }
    } catch {
      setStatus('error'); setErrorMsg('Algo salió mal. Inténtalo de nuevo en un momento.')
    }
  }

  return (
    <div className="email-flyout" role="dialog" aria-label="Suscríbete al boletín">
      <button className="email-flyout-close" onClick={close} aria-label="Cerrar">×</button>

      <div className="email-flyout-img" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mascot/pros.webp" alt="" width={480} height={391} />
      </div>

      <div className="email-flyout-body">
        {status === 'success' ? (
          <div className="email-flyout-success">
            <span className="email-flyout-check" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="18" height="18"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <div className="email-flyout-headline">{SUCCESS_TITLE}</div>
            <p className="email-flyout-consent" style={{ fontSize: 13 }}>{SUCCESS_TEXT}</p>
          </div>
        ) : (
          <>
            <span className="rp-kicker">{KICKER}</span>
            <div className="email-flyout-big">{HEADLINE_BIG}</div>
            <div className="email-flyout-sub">{HEADLINE_SUB}</div>
            <ul className="email-flyout-perks">
              {PERKS.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <form onSubmit={submit} noValidate>
              {/* Honeypot for bots — hidden from people */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} aria-hidden="true" />
              <input
                className="email-flyout-input"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                aria-label="Correo electrónico"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (status === 'error') setStatus('idle') }}
              />
              {status === 'error' && <div className="email-flyout-error">{errorMsg}</div>}
              <button type="submit" className="email-flyout-btn email-flyout-btn--pulse" disabled={status === 'loading'}>
                {status === 'loading' ? 'Enviando…' : CTA}
              </button>
            </form>
            <p className="email-flyout-consent">{CONSENT}</p>
          </>
        )}
      </div>
    </div>
  )
}
