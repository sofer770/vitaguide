// דף סטטיסטיקה למנהל בלבד: https://sofer770.github.io/vitaguide/#/stats
// בפורמט של "מטבח חי": סיכום כללי, היום, מקורות הגעה ו-30 הימים האחרונים.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, LogOut } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { BarChart3 } from 'lucide-react'
import { ADMIN_LOCK, AuthError, TRACK_START, fetchDashboard, getToken, parseYmd, setToken, unlockToken, type Dashboard } from '../lib/stats'

const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base dark:border-white/15 dark:bg-white/5'
const fmtDate = (d: string) => parseYmd(d).toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' })
const box = 'rounded-2xl border border-amber-900/10 bg-[#fffdf8] dark:border-white/10 dark:bg-white/5'

function Card({ value, label, sub }: { value: number | string; label: string; sub?: string }) {
  return (
    <div className={`${box} p-4 text-center`}>
      <p className="text-3xl font-extrabold tabular-nums text-teal-800 dark:text-teal-200">{value}</p>
      <p className="mt-1 text-sm font-bold">{label}</p>
      {sub && <p className="mt-0.5 text-[11px] leading-snug muted">{sub}</p>}
    </div>
  )
}

const th = 'p-2 text-start text-xs font-semibold muted'
const td = 'p-2 tabular-nums'
const dash = (n: number | null) => (n === null ? '-' : n)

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
  const [authErr, setAuthErr] = useState('')
  const [data, setData] = useState<Dashboard>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [at, setAt] = useState<Date>()

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setData(await fetchDashboard()); setAt(new Date()) } catch (e) {
      if (e instanceof AuthError) { try { localStorage.removeItem('vg-admin-token') } catch { /* */ } setAuthErr(e.message); setLogged(false); return }
      setError(e instanceof Error ? e.message : 'שגיאה')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { if (logged) void load() }, [logged, load])

  if (!logged) return <Login key={authErr} initialError={authErr} onDone={() => { setAuthErr(''); setLogged(true) }} />

  const maxV = Math.max(1, ...(data?.days ?? []).map((d) => d.visitors))
  const srcAll = Math.max(1, (data?.sources ?? []).reduce((a, s) => a + s.all, 0))
  const maxS = Math.max(1, ...(data?.sources ?? []).map((s) => s.all))

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">VitaGuide - נתוני שימוש</h1>
          {data && <p className="text-sm muted">נתונים מ-{fmtDate(data.from)} ועד היום{at && ` · עודכן ${fmtDate(data.days[0].day)} ${at.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`}</p>}
        </div>
        <button type="button" className="btn-ghost text-sm" onClick={() => void load()} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> רענון</button>
      </header>

      <p className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">✓ המכשיר הזה מזוהה כמכשיר מנהל: הכניסות שלך ממנו לאפליקציה לא נספרות.</p>
      {error && <p role="alert" className="rounded-xl border-s-4 border-rose-500 bg-rose-50 p-3 text-sm font-semibold text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">{error}</p>}
      {!data && loading && <p className="muted">טוען…</p>}

      {data && (
        <>
          <section className="grid grid-cols-3 gap-2 sm:gap-3" aria-label="סיכום">
            <Card value={data.totals.visitors} label="מבקרים (מכשירים)" sub="מכשירים שונים שפתחו את האפליקציה" />
            <Card value={data.totals.installs} label="התקנות" sub="התקינו, או פתחו מהאייקון במסך הבית" />
            <Card value={data.totals.opens} label="פתיחות" sub="סך כל הכניסות לאפליקציה" />
          </section>

          <section aria-labelledby="today-h">
            <h2 id="today-h" className="mb-2 font-bold">היום</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <Card value={data.today.visitors} label="מבקרים היום" />
              <Card value={dash(data.today.fresh)} label="מבקרים חדשים" />
              <Card value={data.today.installs} label="התקנות חדשות" />
              <Card value={dash(data.today.opens)} label="פתיחות" />
            </div>
          </section>

          <section aria-labelledby="src-h">
            <h2 id="src-h" className="mb-2 font-bold">מאיפה הגיעו מבקרים חדשים</h2>
            <div className={`${box} overflow-x-auto`}>
              <table className="w-full text-sm">
                <thead className="bg-amber-900/5 dark:bg-white/5"><tr><th className={th}>מקור</th><th className={th}>היום</th><th className={th}>30 יום</th><th className={th}>מההתחלה</th><th className={th}>אחוז</th></tr></thead>
                <tbody>
                  {data.sources.map((s) => (
                    <tr key={s.name} className="border-t border-amber-900/10 dark:border-white/10">
                      <td className="p-2">{s.name}</td><td className={td}>{s.today}</td><td className={td}>{s.d30}</td>
                      <td className={td}><span className="flex items-center gap-2"><span className="h-2 rounded-full bg-teal-700" style={{ width: `${Math.max(4, (s.all / maxS) * 90)}px` }} />{s.all}</span></td>
                      <td className={td}>{Math.round((s.all / srcAll) * 100)}%</td>
                    </tr>
                  ))}
                  {!data.sources.length && <tr><td colSpan={5} className="p-3 text-center muted">יוצג החל מ-{fmtDate(TRACK_START)}</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="days-h">
            <h2 id="days-h" className="mb-2 font-bold">30 הימים האחרונים</h2>
            <div className={`${box} overflow-x-auto`}>
              <table className="w-full text-sm">
                <thead className="bg-amber-900/5 dark:bg-white/5"><tr><th className={th}>תאריך</th><th className={th}>מבקרים</th><th className={th}>חדשים</th><th className={th}>פתיחות</th><th className={th}>מהאייקון</th><th className={th}>התקנות</th></tr></thead>
                <tbody>
                  {data.days.map((d, i) => (
                    <tr key={d.day} className={`border-t border-amber-900/10 dark:border-white/10 ${i === 0 ? 'bg-emerald-50 dark:bg-emerald-400/10' : ''}`}>
                      <td className={td}>{fmtDate(d.day)}</td>
                      <td className={td}><span className="flex items-center gap-2">{d.visitors}<span className="h-1.5 rounded-full bg-teal-700" style={{ width: `${d.visitors ? Math.max(3, (d.visitors / maxV) * 70) : 0}px` }} /></span></td>
                      <td className={`${td} ${d.fresh ? 'font-semibold text-amber-700 dark:text-amber-300' : ''}`}>{dash(d.fresh)}</td>
                      <td className={td}>{dash(d.opens)}</td><td className={td}>{d.icon}</td><td className={td}>{d.installs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <p className="text-xs leading-relaxed muted">
            <b>איך סופר:</b> כל מכשיר נספר באופן אנונימי. לא נשמרים שמות, כתובות IP או פרטים אישיים. "מבקרים" = מכשירים שונים שפתחו את האפליקציה באותו יום. "חדשים" = מכשירים שנכנסו בפעם הראשונה.
            "פתיחות" = כניסות לאפליקציה (כמה כניסות קרובות באותו מכשיר עשויות להיספר כאחת). "מהאייקון" = פתיחות מהאפליקציה המותקנת. "התקנות" = מכשיר שפתח לראשונה את האפליקציה המותקנת (אנדרואיד, אייפון, מחשב ו-APK).
            "מקור" נקבע בכניסה הראשונה של כל מבקר: קישור ישיר (וואטסאפ, הודעה, מועדפים), או האתר שממנו הגיע.
            מונה המבקרים החדשים, המקורות והפתיחות פועל מ-{fmtDate(TRACK_START)}; בימים שלפני כן מוצג "-", והסיכום הכללי מבוסס על סך המבקרים היומי.
          </p>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <Link to="/" className="btn-ghost">לאפליקציה</Link>
        <button type="button" className="btn-ghost ms-auto text-sm muted" onClick={() => { setToken(null); setLogged(false); setData(undefined) }}><LogOut className="h-4 w-4" /> יציאה</button>
      </div>
    </div>
  )
}
