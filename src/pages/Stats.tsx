// דף סטטיסטיקה למנהל בלבד: https://sofer770.github.io/vitaguide/#/stats
// כניסה פעם אחת בכל מכשיר (סיסמה קצרה או מפתח API). המכשיר שנכנס לא נספר בסטטיסטיקה.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, RefreshCw, LogOut, KeyRound } from 'lucide-react'
import { PageHeader } from '../components/ui'
import {
  ADMIN_LOCK, AuthError, COUNTING_START, addDays, fetchStats, fetchSummary, getToken, lockToken, parseYmd, setToken, unlockToken, ymd,
  type DayRow, type Row, type Stats as StatsData,
} from '../lib/stats'

const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base dark:border-white/15 dark:bg-white/5'
const fmtDay = (d: string) => parseYmd(d).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', year: '2-digit' })
const fmtShort = (d: string) => parseYmd(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })
const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר']

type Preset = { id: string; label: string; get: () => [string, string] }
const today = () => ymd(new Date())
const PRESETS: Preset[] = [
  { id: 'today', label: 'היום', get: () => [today(), today()] },
  { id: 'yesterday', label: 'אתמול', get: () => [addDays(today(), -1), addDays(today(), -1)] },
  { id: '7', label: '7 ימים', get: () => [addDays(today(), -6), today()] },
  { id: '30', label: '30 ימים', get: () => [addDays(today(), -29), today()] },
  { id: 'month', label: 'החודש', get: () => { const d = new Date(); return [ymd(new Date(d.getFullYear(), d.getMonth(), 1)), today()] } },
  { id: 'prev', label: 'החודש הקודם', get: () => { const d = new Date(); return [ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)), ymd(new Date(d.getFullYear(), d.getMonth(), 0))] } },
  { id: '90', label: '90 ימים', get: () => [addDays(today(), -89), today()] },
  { id: 'all', label: 'מההתחלה', get: () => [COUNTING_START, today()] },
]

type Group = 'day' | 'week' | 'month'
function groupRows(rows: DayRow[], g: Group): (DayRow & { label: string })[] {
  if (g === 'day') return rows.map((r) => ({ ...r, label: fmtDay(r.day) }))
  const map = new Map<string, DayRow & { label: string }>()
  for (const r of rows) {
    const d = parseYmd(r.day)
    let key: string, label: string
    if (g === 'week') {
      const sun = addDays(r.day, -d.getDay()) // שבוע מתחיל ביום ראשון
      key = sun; label = `${fmtShort(sun)} - ${fmtShort(addDays(sun, 6))}`
    } else {
      key = r.day.slice(0, 7); label = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
    }
    const cur = map.get(key) ?? { day: key, label, visitors: 0, installs: 0, launches: 0, apk: 0 }
    cur.visitors += r.visitors; cur.installs += r.installs; cur.launches += r.launches; cur.apk += r.apk
    map.set(key, cur)
  }
  return [...map.values()].sort((a, b) => b.day.localeCompare(a.day))
}

function Kpi({ label, value, sub }: { label: string; value?: number; sub?: string }) {
  return (
    <div className="card p-3 text-center sm:p-4">
      <p className="text-3xl font-extrabold tabular-nums text-teal-700 dark:text-teal-300">{value ?? '…'}</p>
      <p className="mt-1 text-xs font-semibold sm:text-sm">{label}</p>
      {sub && <p className="text-[11px] muted">{sub}</p>}
    </div>
  )
}

function BarList({ title, rows, empty = 'אין נתונים בטווח הזה' }: { title: string; rows: Row[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  const sum = rows.reduce((a, r) => a + r.count, 0) || 1
  return (
    <section className="card p-4" aria-label={title}>
      <h2 className="mb-3 font-bold">{title}</h2>
      {rows.length === 0 ? <p className="text-sm muted">{empty}</p> : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="flex justify-between gap-2 text-sm">
                <span className="min-w-0 truncate font-medium">{r.name}</span>
                <span className="shrink-0 tabular-nums muted"><b className="text-navy-900 dark:text-white">{r.count}</b> · {Math.round((r.count / sum) * 100)}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                <div className="h-full rounded-full bg-teal-500" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Chart({ rows }: { rows: DayRow[] }) {
  const data = [...rows].reverse()
  const max = Math.max(1, ...data.map((r) => r.visitors))
  if (data.length < 2) return null
  return (
    <section className="card p-4" aria-label="גרף מבקרים לפי יום">
      <h2 className="mb-1 font-bold">מבקרים לפי יום</h2>
      <p className="mb-3 text-xs muted">הגבוה ביותר: {max} ביום</p>
      <div className="flex h-32 items-end gap-[2px] border-b border-slate-200 dark:border-white/10" dir="ltr">
        {data.map((r) => (
          <div key={r.day} title={`${fmtDay(r.day)}: ${r.visitors}`} className={r.visitors ? 'flex-1 rounded-t bg-teal-500' : 'flex-1 bg-slate-100 dark:bg-white/10'} style={{ height: r.visitors ? `${(r.visitors / max) * 100}%` : 2 }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs muted" dir="ltr"><span>{fmtShort(data[0].day)}</span><span>{fmtShort(data[data.length - 1].day)}</span></div>
    </section>
  )
}

function Login({ onDone, initialError = '' }: { onDone: () => void; initialError?: string }) {
  const [v, setV] = useState('')
  const [err, setErr] = useState(initialError)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    const s = v.trim()
    if (!s) return
    setErr('')
    if (s.length < 30) {
      if (!ADMIN_LOCK) { setErr('עדיין לא הוגדרה סיסמה קצרה. בכניסה הראשונה הדביקו את מפתח ה-API המלא.'); return }
      setBusy(true)
      const t = await unlockToken(s)
      setBusy(false)
      if (!t) { setErr('הסיסמה שגויה'); return }
      setToken(t)
    } else setToken(s)
    onDone()
  }
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="סטטיסטיקה" subtitle="אזור למנהל האפליקציה בלבד" icon={<BarChart3 className="h-6 w-6" />} />
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <label htmlFor="stats-key" className="block font-semibold">סיסמת מנהל</label>
        <input id="stats-key" className={input} dir="ltr" type="password" autoComplete="current-password" value={v} onChange={(e) => setV(e.target.value)} placeholder="סיסמה קצרה, או מפתח ה-API המלא" />
        {err && <p role="alert" className="text-sm font-semibold text-rose-600">{err}</p>}
        <p className="text-xs muted">נכנסים פעם אחת בכל מכשיר. מאותו רגע הכניסה נשמרת, והכניסות מהמכשיר הזה לא נספרות בסטטיסטיקה.</p>
        <div className="flex gap-2">
          <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'בודק…' : 'כניסה'}</button>
          <Link to="/" className="btn-ghost">לאפליקציה</Link>
        </div>
      </form>
      <details className="card mt-4 p-4 text-sm leading-relaxed">
        <summary className="cursor-pointer font-semibold">איך משיגים את מפתח ה-API? (פעם אחת)</summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5">
          <li>מתחברים ל-GoatCounter ופותחים את <a className="font-semibold text-teal-700 underline dark:text-teal-300" dir="ltr" href="https://vitaguide.goatcounter.com/user/api" target="_blank" rel="noopener">vitaguide.goatcounter.com/user/api</a> (בכתובת חייב להופיע vitaguide).</li>
          <li>לוחצים <b dir="ltr">New API token</b>, נותנים שם (למשל: stats), ומסמנים רק <b dir="ltr">Read statistics</b>.</li>
          <li>לוחצים <b dir="ltr">Create</b>, מעתיקים את המפתח הארוך ומדביקים כאן.</li>
        </ol>
      </details>
    </div>
  )
}

export default function Stats() {
  const [logged, setLogged] = useState(() => !!getToken())
  const [preset, setPreset] = useState('30')
  const [[from, to], setRange] = useState<[string, string]>(() => PRESETS.find((p) => p.id === '30')!.get())
  const [group, setGroup] = useState<Group>('day')
  const [sum, setSum] = useState<{ today: number; week: number; month: number; all: number }>()
  const [data, setData] = useState<StatsData>()
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [at, setAt] = useState<Date>()
  const [pass, setPass] = useState('')
  const [lockCode, setLockCode] = useState('')
  const [authErr, setAuthErr] = useState('')

  const load = useCallback(async (f: string, t: string, withSummary: boolean) => {
    setLoading(true); setError(''); setProgress(0)
    try {
      if (withSummary) setSum(await fetchSummary())
      setData(await fetchStats(f, t, setProgress))
      setAt(new Date())
    } catch (e) {
      if (e instanceof AuthError) { try { localStorage.removeItem('vg-admin-token') } catch { /* */ } setAuthErr(e.message); setLogged(false); return }
      setError(e instanceof Error ? e.message : 'שגיאה')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { if (logged) void load(from, to, true) }, [logged]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (p: Preset) => { const r = p.get(); setPreset(p.id); setRange(r); if (r[1] > addDays(r[0], 45) && group === 'day') setGroup('week'); void load(r[0], r[1], false) }
  const custom = (f: string, t: string) => { setPreset('custom'); setRange([f, t]) }
  const rows = useMemo(() => (data ? groupRows(data.daily, group) : []), [data, group])

  if (!logged) return <Login key={authErr} initialError={authErr} onDone={() => { setAuthErr(''); setLogged(true) }} />

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader title="סטטיסטיקה" subtitle="רק עבורך. הכניסות מהמכשיר הזה לא נספרות." icon={<BarChart3 className="h-6 w-6" />} />

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={() => void load(from, to, true)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> {loading ? `טוען… ${Math.round(progress * 100)}%` : 'רענון'}
        </button>
        <button type="button" className="btn-ghost text-sm" onClick={() => { try { localStorage.removeItem('vg-admin-token') } catch { /* */ } setError(''); setLogged(false) }}><KeyRound className="h-4 w-4" /> החלפת מפתח</button>
        {at && <span className="text-xs muted">עודכן בשעה {at.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</span>}
      </div>
      {error && (
        <div role="alert" className="card border-s-4 border-rose-500 p-4 text-sm font-semibold text-rose-700 dark:text-rose-300">
          <p>{error}</p>
          <button type="button" className="btn-ghost mt-2" onClick={() => { try { localStorage.removeItem('vg-admin-token') } catch { /* */ } setAuthErr(''); setError(''); setLogged(false) }}>
            <KeyRound className="h-4 w-4" /> הכנסת מפתח אחר
          </button>
        </div>
      )}

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" aria-label="סיכום מבקרים">
        <Kpi label="מבקרים היום" value={sum?.today} />
        <Kpi label="מבקרים ב-7 ימים" value={sum?.week} />
        <Kpi label="מבקרים ב-30 יום" value={sum?.month} />
        <Kpi label="מבקרים מההתחלה" value={sum?.all} sub={`מאז ${fmtShort(COUNTING_START)}`} />
      </section>

      <section className="card space-y-3 p-4" aria-label="בחירת טווח תאריכים">
        <h2 className="font-bold">טווח תאריכים</h2>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => pick(p)} aria-pressed={preset === p.id}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${preset === p.id ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-white/10'}`}>{p.label}</button>
          ))}
        </div>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (from <= to) void load(from, to, false) }}>
          <label className="text-sm">מתאריך<input type="date" className={input} value={from} min={COUNTING_START} max={to} onChange={(e) => e.target.value && custom(e.target.value, to)} /></label>
          <label className="text-sm">עד תאריך<input type="date" className={input} value={to} min={from} max={today()} onChange={(e) => e.target.value && custom(from, e.target.value)} /></label>
          <button type="submit" className="btn-ghost" disabled={loading || from > to}>הצגה</button>
        </form>
        <p className="text-xs muted">מוצג: {fmtDay(from)}{from !== to && ` עד ${fmtDay(to)}`}</p>
      </section>

      {data && (
        <>
          <section className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" aria-label="סיכום הטווח">
            <Kpi label="מבקרים בטווח" value={data.visitors} />
            <Kpi label="התקנות חדשות" value={data.installs} sub="מכשירים שפתחו לראשונה כאפליקציה" />
            <Kpi label="פתיחות כאפליקציה" value={data.launches} sub="מהאפליקציה המותקנת" />
            <Kpi label="הורדות APK" value={data.apk} />
          </section>

          <Chart rows={data.daily} />

          <section className="card overflow-hidden" aria-labelledby="tbl-title">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3 dark:border-white/10">
              <h2 id="tbl-title" className="font-bold">פירוט לפי תאריכים</h2>
              <div className="flex gap-1" role="group" aria-label="קיבוץ">
                {([['day', 'יום'], ['week', 'שבוע'], ['month', 'חודש']] as const).map(([g, l]) => (
                  <button key={g} type="button" onClick={() => setGroup(g)} aria-pressed={group === g}
                    className={`rounded-lg px-3 py-1 text-sm font-semibold ${group === g ? 'bg-navy-700 text-white dark:bg-teal-600' : 'bg-slate-100 dark:bg-white/10'}`}>{l}</button>
                ))}
              </div>
            </div>
            <div className="max-h-[28rem] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 text-start dark:bg-navy-900">
                  <tr>
                    <th scope="col" className="p-2 text-start font-semibold">{group === 'day' ? 'יום' : group === 'week' ? 'שבוע' : 'חודש'}</th>
                    <th scope="col" className="p-2 text-center font-semibold">מבקרים</th>
                    <th scope="col" className="p-2 text-center font-semibold">התקנות</th>
                    <th scope="col" className="p-2 text-center font-semibold">פתיחות</th>
                    <th scope="col" className="p-2 text-center font-semibold">APK</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.day} className="border-t border-slate-100 dark:border-white/5">
                      <td className="p-2">{r.label}</td>
                      <td className="p-2 text-center font-bold tabular-nums">{r.visitors}</td>
                      <td className="p-2 text-center tabular-nums">{r.installs}</td>
                      <td className="p-2 text-center tabular-nums">{r.launches}</td>
                      <td className="p-2 text-center tabular-nums">{r.apk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-3 md:grid-cols-2">
            <BarList title="מכשירים (סוג מסך)" rows={data.sizes} />
            <BarList title="מערכות הפעלה" rows={data.systems} />
            <BarList title="דפדפנים" rows={data.browsers} />
            <BarList title="מדינות" rows={data.locations} />
            <BarList title="מאיפה הגיעו (קישורים מפנים)" rows={data.refs} empty="אין הפניות בטווח הזה (רוב הכניסות ישירות או מוואטסאפ)" />
            <BarList title="התקנות ופעולות" rows={data.events_} />
          </div>
          <BarList title="העמודים והכרטיסים הנצפים ביותר" rows={data.pages} />
          <p className="text-xs leading-relaxed muted">
            "מבקרים" נספרים פעם אחת לכל מכשיר בכל עמוד ביום. "התקנות חדשות" נספרות פעם אחת בכל מכשיר, בפתיחה הראשונה של האפליקציה המותקנת (אייפון, אנדרואיד, מחשב ו-APK).
            הנתונים אנונימיים (GoatCounter), ללא עוגיות וללא מידע מזהה. מכשירים, דפדפנים ומדינות לפי שעון UTC.
          </p>
        </>
      )}

      <details className="card p-4 text-sm">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold"><KeyRound className="h-4 w-4" /> {ADMIN_LOCK ? 'החלפת הסיסמה הקצרה' : 'הגדרת סיסמה קצרה (לכניסה קלה ממכשירים נוספים)'}</summary>
        <p className="mt-2 muted">בוחרים סיסמה קצרה ולוחצים "יצירת קוד". שולחים לי את הקוד שמופיע, ואכניס אותו לאפליקציה. מאז, בכל מכשיר חדש מספיק להקליד את הסיסמה הקצרה.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input className={`${input} w-48`} dir="ltr" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="סיסמה קצרה" aria-label="סיסמה קצרה חדשה" />
          <button type="button" className="btn-ghost" disabled={pass.trim().length < 4}
            onClick={async () => { const t = getToken(); if (t) setLockCode(await lockToken(t, pass.trim())) }}>יצירת קוד</button>
        </div>
        {pass && pass.trim().length < 4 && <p className="mt-1 text-xs muted">לפחות 4 תווים</p>}
        {lockCode && (
          <div className="mt-3">
            <textarea readOnly dir="ltr" rows={3} className={`${input} font-mono text-xs`} value={lockCode} onFocus={(e) => e.currentTarget.select()} aria-label="הקוד לשליחה" />
            <button type="button" className="btn-ghost mt-2" onClick={() => void navigator.clipboard?.writeText(lockCode)}>העתקת הקוד</button>
            <p className="mt-1 text-xs muted">הקוד מוצפן. אי אפשר לקרוא ממנו את הסיסמה.</p>
          </div>
        )}
      </details>

      <div className="flex flex-wrap gap-2">
        <Link to="/" className="btn-ghost">לאפליקציה</Link>
        <button type="button" className="btn-ghost ms-auto text-sm muted" onClick={() => { setToken(null); setLogged(false); setData(undefined); setSum(undefined) }}>
          <LogOut className="h-4 w-4" /> יציאה
        </button>
      </div>
    </div>
  )
}
