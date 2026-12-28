// רישום אירועי שימוש (כמו ב"צמחי מרפא"): כל פעולה נרשמת כאירוע במכשיר,
// ואם הוגדר STATS_URL גם בגיליון Google של בעל האפליקציה.
// מכשיר מנהל מסומן ואינו נספר.
import { STATS_URL } from './config'

/** אירוע: [זמן, יום, מכשיר, סוג, a, b, c] */
export type Ev = [number, string, string, string, string, string, string]

const ADMIN_KEY = 'vg-admin-no-stats'
export function isAdmin() {
  try { return localStorage.getItem(ADMIN_KEY) === '1' } catch { return false }
}

function get<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v === null ? d : (JSON.parse(v) as T) } catch { return d }
}
function set(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* */ }
}

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export function hash32(s: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}
export function deviceId(): string {
  let d = get<string>('vg-did', '')
  if (!d) { d = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); set('vg-did', d) }
  return d
}
export const devType = () => /iPad|Tablet/i.test(navigator.userAgent) ? 'טאבלט' : /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'טלפון' : 'מחשב'

let queue: Ev[] = []
let timer: ReturnType<typeof setTimeout> | undefined
const pushLocal = (ev: Ev) => { const log = get<Ev[]>('vg-evlog', []); log.push(ev); set('vg-evlog', log.slice(-2000)) }
export const localEvents = () => get<Ev[]>('vg-evlog', [])
export const clearLocalEvents = () => { try { localStorage.removeItem('vg-evlog') } catch { /* */ } }

export function logEvent(type: string, a: unknown = '', b: unknown = '', c: unknown = '') {
  if (isAdmin()) return
  const ev: Ev = [Date.now(), todayKey(), deviceId(), type, String(a).slice(0, 120), String(b).slice(0, 120), String(c).slice(0, 60)]
  pushLocal(ev)
  if (!STATS_URL) return
  queue.push(ev)
  clearTimeout(timer)
  if (type === 'open' || type === 'login' || type === 'install') flushEvents()
  else timer = setTimeout(flushEvents, 1500)
}
export function flushEvents() {
  if (!STATS_URL || !queue.length) return
  const body = JSON.stringify({ batch: queue }); queue = []
  try { if (navigator.sendBeacon && navigator.sendBeacon(STATS_URL, new Blob([body], { type: 'text/plain' }))) return } catch { /* */ }
  fetch(STATS_URL, { method: 'POST', mode: 'no-cors', body }).catch(() => { /* */ })
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushEvents() })
addEventListener('pagehide', flushEvents)

/** סימון/ביטול מכשיר מנהל. נרשם גם בגיליון, כדי שכל האירועים של המכשיר (גם מלפני הסימון) לא ייספרו */
export function setAdminDevice(on: boolean) {
  try { if (on) localStorage.setItem(ADMIN_KEY, '1'); else localStorage.removeItem(ADMIN_KEY) } catch { /* */ }
  const ev: Ev = [Date.now(), todayKey(), deviceId(), on ? 'admin' : 'unadmin', '', '', '']
  pushLocal(ev)
  if (on) queue = queue.filter((e) => e[2] !== deviceId())
  if (STATS_URL) { queue.push(ev); flushEvents() }
}

export const bump = (name: string) => logEvent('act', name)

function detectSource() {
  try {
    const p = new URLSearchParams(location.search), s = p.get('src') || p.get('utm_source')
    if (s) return s.toLowerCase().slice(0, 40)
    const r = document.referrer ? new URL(document.referrer) : null
    if (r && r.host && r.host !== location.host) return r.host.replace(/^www\.|^m\.|^l\./, '')
  } catch { /* */ }
  return 'direct'
}

/** "פתיחה" נספרת לכל היותר פעם ב-10 דקות לכל מכשיר */
export function trackOpen(fromIcon: boolean, userSub?: string) {
  if (isAdmin()) return
  const now = Date.now(), last = get<number>('vg-lastOpen', 0); set('vg-lastOpen', now)
  if (now - last < 10 * 60 * 1000) return
  const isNew = !get<string>('vg-did', ''); deviceId()
  let src = get<string>('vg-src', ''); if (!src) { src = detectSource(); set('vg-src', src) }
  let inst = false
  if (fromIcon && !get<number>('vg-instSeen', 0)) { set('vg-instSeen', 1); inst = true }
  const uh = userSub ? hash32(userSub).toString(36) : ''
  logEvent('open', src, devType(), (isNew ? 'n' : '') + (fromIcon ? 'i' : '') + (inst ? 'I' : '') + '|' + uh)
}
export function markInstalled() {
  if (!get<number>('vg-instSeen', 0)) { set('vg-instSeen', 1); logEvent('install', get<string>('vg-src', '') || 'direct', devType()) }
}
