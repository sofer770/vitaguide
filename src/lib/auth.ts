// כניסה עם Google (הכניסה היחידה לאפליקציה), כמו ב"צמחי מרפא".
// מ-Google מתקבלים רק שם, כתובת מייל ותמונת פרופיל, לצורך זיהוי בלבד.
import { useSyncExternalStore } from 'react'
import { GOOGLE_CLIENT_ID } from './config'
import { devType, flushEvents, hash32, logEvent } from './events'
import { platform } from './install'

export interface User { sub: string; name: string; email: string; pic: string; at: number }

type GsiId = {
  initialize: (o: Record<string, unknown>) => void
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void
  prompt: () => void
  disableAutoSelect: () => void
}
declare global { interface Window { google?: { accounts: { id: GsiId } } } }

const KEY = 'vg-user'
const subs = new Set<() => void>()
let cached: User | null | undefined
export function getUser(): User | null {
  if (cached !== undefined) return cached
  try { cached = JSON.parse(localStorage.getItem(KEY) || 'null') as User | null } catch { cached = null }
  return cached
}
function setUser(u: User | null) {
  cached = u
  try { if (u) localStorage.setItem(KEY, JSON.stringify(u)); else localStorage.removeItem(KEY) } catch { /* */ }
  subs.forEach((f) => f())
}
export function useUser() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, getUser, getUser)
}

export const inFrame = () => { try { return window.self !== window.top } catch { return true } }
export const gsiAvailable = () => !!GOOGLE_CLIENT_ID && location.protocol === 'https:' && !inFrame()
/** הכניסה היא חובה באתר ובאפליקציה המותקנת מהדפדפן. אפליקציית האנדרואיד (APK) פטורה: Google חוסמת בה התחברות */
export const loginRequired = () => gsiAvailable() && !platform.isNative()
/** דפדפנים פנימיים של אפליקציות (פייסבוק, אינסטגרם ועוד): Google חוסמת בהם התחברות */
export const inAppBrowser = () => /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Line\/|LinkedInApp|TikTok|musical_ly|BytedanceWebview|Snapchat|Pinterest|; wv\)/i.test(navigator.userAgent)

function decodeJwt(t: string): Record<string, string> | null {
  try {
    const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(decodeURIComponent(atob(p).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')))
  } catch { return null }
}
let onLogin: ((u: User) => void) | undefined
export const setLoginListener = (f: (u: User) => void) => { onLogin = f }

function onCredential(resp: { credential: string }) {
  const p = decodeJwt(resp.credential)
  if (!p || p.aud !== GOOGLE_CLIENT_ID) return
  const u: User = { sub: p.sub, name: p.name || '', email: p.email || '', pic: p.picture || '', at: Date.now() }
  setUser(u)
  const standalone = matchMedia('(display-mode: standalone)').matches
  logEvent('login', u.email, u.name, hash32(u.sub).toString(36) + '|' + devType() + '|' + (standalone ? 'i' : '') + '|g')
  flushEvents()
  onLogin?.(u)
}

let loading: Promise<boolean> | null = null
export function loadGSI(): Promise<boolean> {
  if (!gsiAvailable()) return Promise.resolve(false)
  return (loading ??= new Promise<boolean>((res) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true
    s.onload = () => {
      try { window.google!.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onCredential, auto_select: true, ux_mode: 'popup' }) } catch { /* */ }
      res(true)
    }
    s.onerror = () => { loading = null; res(false) }
    document.head.appendChild(s)
  }))
}

export function logout() {
  try { window.google?.accounts.id.disableAutoSelect() } catch { /* */ }
  setUser(null)
}
