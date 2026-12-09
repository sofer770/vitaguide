// קריאת נתוני הסטטיסטיקה מ-GoatCounter עבור דף המנהל (#/stats).
// הקריאה נעשית עם מפתח API לקריאה בלבד, שנשמר רק במכשיר של המנהל.
// מכשיר שבו נשמר המפתח לא נספר בסטטיסטיקה.
import { GC_CODE, setAdmin } from './analytics'

const KEY_TOKEN = 'vg-admin-token'
const API = `https://${GC_CODE}.goatcounter.com/api/v0`

/** תחילת המדידה (הפעלת המונה) */
export const COUNTING_START = '2026-12-04'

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

type DayStat = { day: string; daily?: number; hourly?: number[] }
type TotalRes = { total?: number; total_events?: number; stats?: DayStat[] }
type HitsRes = { hits?: { path: string; event?: boolean; count?: number; stats?: DayStat[] }[]; more?: boolean }

const dayCount = (s: DayStat) => s.daily || (s.hourly ?? []).reduce((a, b) => a + b, 0)
const clean = (p: string) => p.replace(/^\//, '')

/** מהיום הזה פועלים המונים החדשים (מבקר חדש, מקור, מבקר יומי, פתיחה). לפניו: הערכה לפי סך המבקרים. */
export const TRACK_START = '2026-12-10'

export type DashDay = { day: string; visitors: number; fresh: number | null; opens: number | null; icon: number; installs: number }
export type Source = { name: string; today: number; d30: number; all: number }
export type Dashboard = {
  from: string
  totals: { visitors: number; installs: number; opens: number }
  today: DashDay
  sources: Source[]
  days: DashDay[] // 30 הימים האחרונים, מהחדש לישן
}

export const SOURCE_NAMES: Record<string, string> = {
  direct: 'קישור ישיר (וואטסאפ, הודעה, מועדפים)',
  'el-habriut.co.il': 'האתר el-habriut.co.il',
  google: 'גוגל',
  facebook: 'פייסבוק',
  instagram: 'אינסטגרם',
}

export async function fetchDashboard(): Promise<Dashboard> {
  const to = ymd(new Date())
  const r = range(COUNTING_START, to)
  const total = await api<TotalRes>('/stats/total', r)
  const hits = await api<HitsRes>('/stats/hits', { ...r, limit: '200', daily: 'true' })

  const totalByDay = new Map<string, number>()
  for (const s of total.stats ?? []) totalByDay.set(s.day, (totalByDay.get(s.day) ?? 0) + dayCount(s))

  // אירוע -> יום -> מספר
  const ev = new Map<string, Map<string, number>>()
  for (const h of hits.hits ?? []) {
    if (!h.event) continue
    const p = clean(h.path)
    const m = ev.get(p) ?? new Map<string, number>()
    for (const s of h.stats ?? []) { const n = dayCount(s); if (n) m.set(s.day, (m.get(s.day) ?? 0) + n) }
    ev.set(p, m)
  }
  const on = (pred: (p: string) => boolean, day: string) => { let n = 0; for (const [p, m] of ev) if (pred(p)) n += m.get(day) ?? 0; return n }
  const is = (name: string) => (p: string) => p === name

  const dayRow = (day: string): DashDay => {
    const tracked = day >= TRACK_START
    return {
      day,
      visitors: tracked ? on(is('visit-day'), day) : totalByDay.get(day) ?? 0,
      fresh: tracked ? on(is('new-visitor'), day) : null,
      opens: tracked ? on(is('open'), day) : null,
      icon: on((p) => p.startsWith('launch-'), day),
      installs: on((p) => p.startsWith('installed-'), day),
    }
  }

  const all: DashDay[] = []
  for (let d = COUNTING_START; d <= to; d = addDays(d, 1)) all.push(dayRow(d))
  const sum = (f: (x: DashDay) => number) => all.reduce((a, x) => a + f(x), 0)

  const from30 = addDays(to, -29)
  const sources: Source[] = []
  for (const [p, m] of ev) {
    if (!p.startsWith('new-from-')) continue
    const key = p.slice('new-from-'.length)
    let t = 0, d30 = 0, a = 0
    for (const [day, n] of m) { if (day < TRACK_START) continue; a += n; if (day >= from30) d30 += n; if (day === to) t += n }
    if (a) sources.push({ name: SOURCE_NAMES[key] ?? key, today: t, d30, all: a })
  }
  sources.sort((x, y) => y.all - x.all)

  return {
    from: COUNTING_START,
    totals: {
      // לפני תחילת המונים החדשים: סך המבקרים היומי משמש הערכה למכשירים ולפתיחות
      visitors: sum((x) => x.fresh ?? x.visitors),
      installs: sum((x) => x.installs),
      opens: sum((x) => x.opens ?? x.visitors),
    },
    today: all[all.length - 1],
    sources,
    days: all.filter((x) => x.day >= from30).reverse(),
  }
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
