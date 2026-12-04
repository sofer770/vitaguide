// קריאת נתוני הסטטיסטיקה מ-GoatCounter עבור דף המנהל (#/stats).
// הקריאה נעשית עם מפתח API לקריאה בלבד, שנשמר רק במכשיר של המנהל.
// מכשיר שבו נשמר המפתח לא נספר בסטטיסטיקה.
import { GC_CODE, setAdmin } from './analytics'

const KEY_TOKEN = 'vg-admin-token'
const API = `https://${GC_CODE}.goatcounter.com/api/v0`

/** תחילת המדידה: דצמבר 2026 */
export const COUNTING_START = '2026-12-01'

/** קוד מוצפן של המפתח, נוצר בדף המנהל ("סיסמה קצרה"). ריק = עדיין לא הוגדרה סיסמה קצרה. */
export const ADMIN_LOCK = 'HlwihAftnUneJfHMoUGDzw==.Wy59+qiRzXdYkiQl.YSjVR1Uvy1XQWG2cSIxxPhcag5bcJSob1WxrQm9BL0lhv3y2nRgBC+1sFHh+5EtYJQSYAkzrVTQ6QTNCRDEtTh4bLQ=='

export function getToken() {
  try { return localStorage.getItem(KEY_TOKEN) } catch { return null }
}
export function setToken(t: string | null) {
  try {
    if (t) localStorage.setItem(KEY_TOKEN, t)
    else localStorage.removeItem(KEY_TOKEN)
  } catch { /* */ }
  if (t) setAdmin(true) // מכשיר המנהל לא נספר (גם אחרי יציאה; ביטול: 5 הקשות על "גרסת תוכן")
}

// ---- תאריכים ----
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s: string, n: number) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d) }
const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, 'Z')

export class AuthError extends Error {}

// GoatCounter מגביל ל-4 בקשות בשנייה, לכן הבקשות נשלחות בזו אחר זו
let last = 0
async function api<T>(path: string, params: Record<string, string>): Promise<T> {
  const token = getToken()
  if (!token) throw new Error('צריך להיכנס עם מפתח המנהל')
  const wait = last + 300 - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  last = Date.now()
  const url = `${API}${path}?${new URLSearchParams(params)}`
  let res: Response | undefined
  for (let attempt = 0; attempt < 3 && !res; attempt++) {
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
    } catch {
      if (attempt < 2) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)))
    }
  }
  if (!res) {
    throw new Error(navigator.onLine === false
      ? 'אין חיבור לאינטרנט.'
      : 'הדפדפן לא הצליח להתחבר ל-goatcounter.com. בדרך כלל זה חוסם פרסומות, "הגנת מעקב" או מצב פרטיות בדפדפן (למשל Brave, סמסונג אינטרנט, AdGuard). אפשר לאשר את האתר בחוסם, או לפתוח את הקישור בכרום רגיל.')
  }
  if (res.status === 429) { await new Promise((r) => setTimeout(r, 1200)); return api(path, params) }
  if (res.status === 401 || res.status === 403) {
    const txt = await res.text().catch(() => '')
    const why = (txt.match(/<p>\s*([^<]+)<\/p>/)?.[1] ?? txt.match(/"error"\s*:\s*"([^"]+)"/)?.[1] ?? '').trim()
    let he = 'המפתח לא התקבל.'
    if (/verif/i.test(why)) he = 'צריך קודם לאמת את כתובת האימייל בחשבון GoatCounter (לחיצה על הקישור במייל שהם שלחו).'
    else if (/unknown token/i.test(why)) he = 'GoatCounter לא מכיר את המפתח הזה באתר vitaguide. כנראה שהמפתח נוצר בחשבון אחר (למשל yair770), או שהועתק רק חלק ממנו.'
    else if (/permission/i.test(why)) he = 'למפתח אין הרשאה "Read statistics". צרו מפתח חדש וסמנו את ההרשאה הזו.'
    else if (/no Authorization/i.test(why)) he = 'המפתח ריק.'
    throw new AuthError(`${he}${why ? ` (הודעת השרת: ${why})` : ''}`)
  }
  if (!res.ok) throw new Error(`שגיאה בקבלת הנתונים (${res.status})`)
  return res.json() as Promise<T>
}

/** טווח: מתחילת יום from ועד סוף יום to (שעון המכשיר) */
function range(from: string, to: string) {
  const p: Record<string, string> = { start: iso(parseYmd(from)) }
  const end = parseYmd(addDays(to, 1))
  if (end.getTime() < Date.now()) p.end = iso(new Date(end.getTime() - 1000))
  return p
}

type TotalRes = { total?: number; total_events?: number; stats?: { day: string; daily?: number; hourly?: number[] }[] }
type HitsRes = { hits?: { path: string; title?: string; event?: boolean; count?: number; stats?: { day: string; daily?: number; hourly?: number[] }[] }[]; more?: boolean }
type ListRes = { stats?: { id?: string; name: string; count: number }[]; more?: boolean }

export type Row = { name: string; count: number }
export type DayRow = { day: string; visitors: number; installs: number; launches: number; apk: number }
export type Stats = {
  from: string; to: string
  visitors: number; events: number
  daily: DayRow[]
  pages: Row[]; events_: Row[]
  installs: number; launches: number; apk: number
  browsers: Row[]; systems: Row[]; sizes: Row[]; locations: Row[]; refs: Row[]
}

const dayCount = (s: { daily?: number; hourly?: number[] }) => s.daily || (s.hourly ?? []).reduce((a, b) => a + b, 0)

/** שמות ידידותיים לאירועים */
export const EVENT_NAMES: Record<string, string> = {
  'installed-android-apk': 'התקנה חדשה: אפליקציית אנדרואיד (APK)',
  'installed-pwa-ios': 'התקנה חדשה: אייפון/אייפד',
  'installed-pwa-android': 'התקנה חדשה: אנדרואיד (מהדפדפן)',
  'installed-pwa-desktop': 'התקנה חדשה: מחשב',
  'install-done': 'התקנה הושלמה (דפדפן כרום/אדג׳)',
  'install-accepted': 'אישור בחלון ההתקנה',
  'install-dismissed': 'ביטול בחלון ההתקנה',
  'install-help-ios': 'נפתחו הוראות התקנה לאייפון',
  'install-help-generic': 'נפתחו הוראות התקנה',
  'apk-download': 'הורדת APK לאנדרואיד',
  'launch-android-apk': 'פתיחה: אפליקציית אנדרואיד (APK)',
  'launch-pwa-ios': 'פתיחה: מותקנת באייפון/אייפד',
  'launch-pwa-android': 'פתיחה: מותקנת באנדרואיד (מהדפדפן)',
  'launch-pwa-desktop': 'פתיחה: מותקנת במחשב',
  'contact-whatsapp': 'יצירת קשר: וואטסאפ',
  'contact-phone': 'יצירת קשר: שיחה',
  'share-item': 'שיתוף כרטיס',
}
const SIZE_NAMES: Record<string, string> = { phone: 'טלפון', largephone: 'טלפון גדול', tablet: 'טאבלט', desktop: 'מחשב', desktophd: 'מחשב (מסך גדול)', unknown: 'לא ידוע' }

const clean = (p: string) => p.replace(/^\//, '')

export async function fetchStats(from: string, to: string, onProgress?: (n: number) => void): Promise<Stats> {
  const r = range(from, to)
  const steps = 8
  let done = 0
  const tick = () => onProgress?.(++done / steps)

  const total = await api<TotalRes>('/stats/total', r); tick()
  const hits = await api<HitsRes>('/stats/hits', { ...r, limit: '200', daily: 'true' }); tick()
  const list = async (page: string) => { const x = await api<ListRes>(`/stats/${page}`, { ...r, limit: '20' }); tick(); return (x.stats ?? []).map((s) => ({ name: s.name || 'לא ידוע', count: s.count })) }
  const browsers = await list('browsers')
  const systems = await list('systems')
  const sizes = (await list('sizes')).map((s) => ({ ...s, name: SIZE_NAMES[s.name.toLowerCase()] ?? s.name }))
  const locations = await list('locations')
  const refs = await list('toprefs')
  done = steps - 1; tick()

  // ימים בטווח (כולל ימים ריקים)
  const byDay = new Map<string, DayRow>()
  for (let d = from; d <= to; d = addDays(d, 1)) byDay.set(d, { day: d, visitors: 0, installs: 0, launches: 0, apk: 0 })
  for (const s of total.stats ?? []) { const row = byDay.get(s.day); if (row) row.visitors += dayCount(s) }

  const pages: Row[] = []
  const events: Row[] = []
  let installs = 0, launches = 0, apk = 0
  for (const h of hits.hits ?? []) {
    const p = clean(h.path)
    const n = Math.max(h.count ?? 0, (h.stats ?? []).reduce((a, s) => a + dayCount(s), 0))
    if (!n) continue
    if (h.event) {
      events.push({ name: EVENT_NAMES[p] ?? h.title ?? p, count: n })
      const kind = p.startsWith('installed-') ? 'installs' : p.startsWith('launch-') ? 'launches' : p === 'apk-download' ? 'apk' : null
      if (kind === 'installs') installs += n; else if (kind === 'launches') launches += n; else if (kind === 'apk') apk += n
      if (kind) for (const s of h.stats ?? []) { const row = byDay.get(s.day); if (row) row[kind] += dayCount(s) }
    } else {
      pages.push({ name: h.title && h.title !== h.path ? `${h.title}` : '/' + p, count: n })
    }
  }
  pages.sort((a, b) => b.count - a.count)
  events.sort((a, b) => b.count - a.count)

  return {
    from, to,
    visitors: Math.max(0, (total.total ?? 0) - (total.total_events ?? 0)),
    events: total.total_events ?? 0,
    daily: [...byDay.values()].sort((a, b) => b.day.localeCompare(a.day)),
    pages: pages.slice(0, 25), events_: events,
    installs, launches, apk,
    browsers, systems, sizes, locations, refs,
  }
}

/** מבקרים לפי יום מתחילת המדידה, לכרטיסי הסיכום (היום / שבוע / חודש / סה"כ) */
export async function fetchSummary(): Promise<{ today: number; week: number; month: number; all: number }> {
  const to = ymd(new Date())
  const t = await api<TotalRes>('/stats/total', range(COUNTING_START, to))
  const m = new Map((t.stats ?? []).map((s) => [s.day, dayCount(s)]))
  const sum = (days: number) => { let n = 0; for (let i = 0; i < days; i++) n += m.get(addDays(to, -i)) ?? 0; return n }
  return { today: sum(1), week: sum(7), month: sum(30), all: [...m.values()].reduce((a, b) => a + b, 0) }
}

// ---- סיסמה קצרה: המפתח הארוך מוצפן בסיסמה (PBKDF2 + AES-GCM) ----
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function deriveKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 300000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export async function lockToken(token: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(token)))
  return `${b64(salt)}.${b64(iv)}.${b64(c)}`
}
export async function unlockToken(password: string, lock = ADMIN_LOCK): Promise<string | null> {
  if (!lock) return null
  try {
    const [s, i, c] = lock.split('.').map(unb64)
    const key = await deriveKey(password, s)
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: i as BufferSource }, key, c as BufferSource))
  } catch { return null }
}
