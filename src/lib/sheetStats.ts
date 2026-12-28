// קריאת הסטטיסטיקה מגיליון Google וסיכום האירועים (כמו ב"צמחי מרפא")
import { STATS_URL } from './config'
import { deviceId, isAdmin, todayKey, type Ev } from './events'

export type Remote = { ok: boolean; error?: string; ver?: number; events?: Ev[]; sheet?: string }

export async function fetchRemote(pass: string): Promise<Remote> {
  const u = STATS_URL + (STATS_URL.includes('?') ? '&' : '?') + 'action=stats&pass=' + encodeURIComponent(pass) + '&_=' + Date.now()
  return fetch(u).then((r) => r.json() as Promise<Remote>)
}
export async function postSheet(body: Record<string, unknown>): Promise<{ ok: boolean; error?: string } | null> {
  return fetch(STATS_URL, { method: 'POST', body: JSON.stringify(body) }).then((x) => x.json()).catch(() => null)
}

export type Day = { vis: Set<string>; neu: number; opens: number; icon: number; inst: number; reg: number }
export type LogEntry = { t: number; g: boolean; icon: boolean; dev: string; did: string }
export type UserRow = { email: string; name: string; first: number; firstDay: string; last: number; count: number; log: LogEntry[] }
export type Agg = {
  D: Record<string, Day>; devs: Record<string, { first: string; src: string }>; srcDev: Record<string, string[]>
  users: Record<string, UserRow>; views: Record<string, number>; items: Record<string, number>; searches: Record<string, number>
  misses: Record<string, number>; acts: Record<string, number>; devTypes: Record<string, number>; first: number
}
export const emptyDay = (): Day => ({ vis: new Set(), neu: 0, opens: 0, icon: 0, inst: 0, reg: 0 })

export function aggregate(all: Ev[]): Agg {
  const adm: Record<string, 1> = {}
  all.forEach((e) => { if (e[3] === 'admin') adm[e[2]] = 1; else if (e[3] === 'unadmin') delete adm[e[2]] })
  if (isAdmin()) adm[deviceId()] = 1
  const events = all.filter((e) => !adm[e[2]]).sort((x, y) => (+x[0] || 0) - (+y[0] || 0))
  const D: Record<string, Day> = {}, devs: Agg['devs'] = {}, srcDev: Agg['srcDev'] = {}, users: Agg['users'] = {}
  const views: Record<string, number> = {}, items: Record<string, number> = {}, searches: Record<string, number> = {}, misses: Record<string, number> = {}, acts: Record<string, number> = {}, devTypes: Record<string, number> = {}
  const day = (k: string) => (D[k] ??= emptyDay())
  const inc = (o: Record<string, number>, k: string) => { o[k] = (o[k] || 0) + 1 }
  let first = Infinity
  // יומן כניסות לכל נרשם: כניסות עם Google + פתיחות של האפליקציה כשהמשתמש מחובר
  const hashEmail: Record<string, string> = {}, devUser: Record<string, string> = {}, devLast: Record<string, { t: number; icon: boolean; dev: string }> = {}
  events.forEach((e) => { if (e[3] === 'login' && e[4]) { const h = String(e[6]).split('|')[0]; if (h) hashEmail[h] = String(e[4]).toLowerCase() } })
  const addLog = (em: string, en: LogEntry) => {
    const u = users[em]; if (!u) return
    const L = u.log, p = L[L.length - 1]
    // פתיחה ומיד אחריה כניסה עם Google מאותו מכשיר: רשומה אחת
    if (en.g && p && !p.g && p.did === en.did && en.t - p.t < 10 * 60 * 1000) { L[L.length - 1] = { ...en, icon: en.icon || p.icon, dev: en.dev || p.dev }; return }
    if (!en.g && p && p.g && p.did === en.did && en.t - p.t < 10 * 60 * 1000) { p.icon ||= en.icon; p.dev ||= en.dev; return }
    L.push(en)
  }
  for (const e of events) {
    const [t, d0, did, type, a, b, c] = e
    first = Math.min(first, +t || Infinity)
    // היום נגזר מזמן האירוע (גוגל שיטס הופך טקסט של תאריך לתאריך)
    const d = +t ? todayKey(new Date(+t)) : String(d0).slice(0, 10)
    if (type === 'open') {
      const cs = String(c), fl = cs.split('|')[0], x = day(d)
      x.vis.add(did); x.opens++
      if (fl.includes('i')) x.icon++
      if (fl.includes('I')) x.inst++
      devLast[did] = { t: +t, icon: fl.includes('i'), dev: String(b) }
      const em = cs.includes('|') ? hashEmail[cs.split('|')[1]] : devUser[did]
      if (em) addLog(em, { t: +t, g: false, icon: fl.includes('i'), dev: String(b || ''), did })
      if (!devs[did]) { devs[did] = { first: d, src: String(a || 'direct') }; inc(devTypes, String(b || '?')) }
      if (fl.includes('n')) x.neu++
    } else if (type === 'install') day(d).inst++
    else if (type === 'login') {
      const em = String(a).toLowerCase(); if (!em) continue
      const u = (users[em] ??= { email: em, name: String(b), first: +t, firstDay: d, last: +t, count: 0, log: [] })
      if (+t < u.first) { u.first = +t; u.firstDay = d }
      if (b) u.name = String(b)
      devUser[did] = em
      const pc = String(c).split('|'), dl = devLast[did], near = !!dl && +t - dl.t < 30 * 60 * 1000
      addLog(em, { t: +t, g: true, icon: pc.length > 2 ? pc[2] === 'i' : !!(near && dl.icon), dev: pc[1] || (dl ? dl.dev : '') || '', did })
    } else if (type === 'view') { if (a === 'item' || a === 'guide') inc(items, (a === 'guide' ? 'g:' : '') + b); else inc(views, String(a)) }
    else if (type === 'search') { inc(searches, String(a)); if (String(b) === '0') inc(misses, String(a)) }
    else if (type === 'act') inc(acts, String(a))
  }
  Object.values(users).forEach((u) => { day(u.firstDay).reg++; u.count = u.log.length; u.last = u.log.length ? u.log[u.log.length - 1].t : u.first })
  Object.values(devs).forEach((v) => { (srcDev[v.src] ??= []).push(v.first) })
  return { D, devs, srcDev, users, views, items, searches, misses, acts, devTypes, first: first === Infinity ? Date.now() : first }
}
