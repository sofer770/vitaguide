// דף סטטיסטיקה למנהל בלבד (#/stats), בפורמט של אפליקציית "צמחי מרפא":
// סיכום, היום, מקורות, 30 ימים, נרשמים (כניסה עם Google), שימוש בתוכן, סיסמת מנהל וחיבור הגיליון.
// הקישור לדף מוצג רק במכשיר שסומן כמכשיר מנהל.
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Copy, Download, Lock, LogOut, RefreshCw, Trash2 } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { STATS_URL } from '../lib/config'
import { isAdmin, localEvents, setAdminDevice, todayKey, type Ev } from '../lib/events'
import { aggregate, emptyDay, fetchRemote, postSheet, type Remote, type UserRow } from '../lib/sheetStats'
import { setToken, unlockToken } from '../lib/stats'
import { getItem, guides } from '../data'
import StatsGoat from './StatsGoat'
import APPS_SCRIPT from '../lib/stats-apps-script.gs?raw'

const PASS_KEY = 'vg-admin-pass'
const getPass = () => { try { return localStorage.getItem(PASS_KEY) || '' } catch { return '' } }
const savePass = (p: string | null) => { try { if (p) localStorage.setItem(PASS_KEY, p); else localStorage.removeItem(PASS_KEY) } catch { /* */ } }

const input = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base dark:border-white/15 dark:bg-white/5'
const box = 'rounded-2xl border border-amber-900/10 bg-[#fffdf8] p-4 dark:border-white/10 dark:bg-white/5'
const th = 'p-2 text-start text-xs font-semibold muted whitespace-nowrap'
const td = 'p-2 tabular-nums'
const row = 'border-t border-amber-900/10 dark:border-white/10'
const h2 = 'mb-2 mt-2 text-lg font-bold'
const linkBtn = 'font-semibold text-teal-700 underline underline-offset-2 dark:text-teal-300'

const SRC_HE: Record<string, string> = {
  direct: 'קישור ישיר (וואטסאפ, הודעה, מועדפים)', facebook: 'פייסבוק', 'facebook.com': 'פייסבוק', instagram: 'אינסטגרם', 'instagram.com': 'אינסטגרם',
  google: 'Google', 'google.com': 'חיפוש Google', 'google.co.il': 'חיפוש Google', whatsapp: 'וואטסאפ', newsletter: 'ניוזלטר',
  youtube: 'יוטיוב', 'youtube.com': 'יוטיוב', 'el-habriut.co.il': 'אתר המרכז לבריאות טבעית',
}
const RN: Record<string, string> = {
  home: 'בית', search: 'חיפוש', browse: 'קטגוריות', combinations: 'שילובים', compare: 'השוואה', guides: 'מדריכים',
  favorites: 'מועדפים', about: 'אודות', install: 'מדריך התקנה',
}
const ACT_HE: Record<string, string> = { favAdds: 'הוספות למועדפים', compareAdds: 'הוספות להשוואה' }
const WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']
const DAY = 864e5

const fmtDay = (k: string) => { const [y, m, d] = k.split('-'); return `${d}/${m}/${y}` }
const fmtTime = (t: number) => new Date(+t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const dt = (t: number) => { const d = new Date(+t); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}` }
const hm = (t: number) => { const d = new Date(+t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
const itemName = (k: string) => k.startsWith('g:') ? (guides.find((g) => g.id === k.slice(2))?.title ?? k) : (getItem(k)?.nameHe ?? k)
const top = (o: Record<string, number>, n = 10) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n)

async function copyText(t: string) { try { await navigator.clipboard.writeText(t); return true } catch { return false } }

function Kpi({ n, t, s }: { n: number; t: string; s?: string }) {
  return (
    <div className={`${box} text-center`}>
      <p className="text-3xl font-extrabold tabular-nums text-teal-800 dark:text-teal-200">{n}</p>
      <p className="mt-1 text-sm font-bold">{t}</p>
      {s && <p className="mt-0.5 text-[11px] leading-snug muted">{s}</p>}
    </div>
  )
}
const Bar = ({ v, m }: { v: number; m: number }) => (
  <span className="inline-block h-2 w-16 overflow-hidden rounded-full bg-teal-900/10 align-middle dark:bg-white/10"><i className="block h-full rounded-full bg-teal-700" style={{ width: `${m ? Math.max(v ? 6 : 0, (v / m) * 100) : 0}%` }} /></span>
)
function Bars({ rows, label }: { rows: [string, number][]; label: (k: string) => React.ReactNode }) {
  if (!rows.length) return <p className="text-sm muted">אין נתונים עדיין.</p>
  const m = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <ul className="space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <li key={k} className="grid grid-cols-[minmax(0,1fr)_5rem_2.5rem] items-center gap-2">
          <span className="truncate">{label(k)}</span>
          <span className="h-2 overflow-hidden rounded-full bg-teal-900/10 dark:bg-white/10"><i className="block h-full rounded-full bg-teal-600" style={{ width: `${(v / m) * 100}%` }} /></span>
          <b className="text-end tabular-nums">{v}</b>
        </li>
      ))}
    </ul>
  )
}

function AdminLogin({ onDone }: { onDone: (pass: string, remote?: Remote) => void }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!pw) return
    setBusy(true); setErr('')
    try {
      if (STATS_URL) {
        const r = await fetchRemote(pw).catch(() => null)
        if (r?.ok) { onDone(pw, r); return }
        if (r?.error === 'bad') { setErr('סיסמה שגויה'); return }
        // אין חיבור לגיליון: אפשר להיכנס עם הסיסמה הקודמת ולראות את נתוני GoatCounter
      }
      const t = await unlockToken(pw)
      if (t) { setToken(t); onDone(pw); return }
      setErr(STATS_URL ? 'סיסמה שגויה, או שאין חיבור לגיליון הסטטיסטיקה.' : 'סיסמה שגויה')
    } finally { setBusy(false) }
  }
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="כניסת מנהל" icon={<Lock className="h-6 w-6" />} />
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <label htmlFor="apw" className="block font-semibold">סיסמה</label>
        <input id="apw" className={input} type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <p role="alert" className="min-h-[1.25rem] text-sm font-semibold text-rose-600">{err}</p>
        <div className="flex gap-2">
          <button className="btn-primary" type="submit" disabled={busy}><Lock className="h-4 w-4" /> {busy ? 'בודק…' : 'כניסה'}</button>
          <Link to="/" className="btn-ghost">לאפליקציה</Link>
        </div>
      </form>
      <p className="mt-3 text-sm muted">הכניסה מסמנת את המכשיר כמכשיר מנהל, והפעילות ממנו לא תיספר בסטטיסטיקה.</p>
    </div>
  )
}

function SheetHelp({ connected, open }: { connected: boolean; open?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <details className={`${box} text-sm leading-relaxed`} open={open}>
      <summary className="cursor-pointer font-bold">חיבור גיליון Google לסטטיסטיקה משותפת ולרשימת הנרשמים {connected ? '(מחובר)' : '(לא מחובר)'}</summary>
      <ol className="mt-2 list-decimal space-y-1 ps-5">
        <li>צרו גיליון Google חדש (<a className={linkBtn} href="https://sheets.new" target="_blank" rel="noopener">sheets.new</a>), למשל בשם "VitaGuide - סטטיסטיקה".</li>
        <li>בתפריט: הרחבות ← Apps Script. מחקו את הקוד שמופיע, והדביקו את הקוד מהכפתור למטה. שמרו.</li>
        <li>לחצו "פריסה" ← "פריסה חדשה" ← סוג: "אפליקציית אינטרנט". הפעלה בתור: <b>אני</b>. גישה: <b>כל אחד</b>. לחצו "פריסה" ואשרו את ההרשאות.</li>
        <li>העתיקו את כתובת ה-Web App (מסתיימת ב-exec) ושלחו אותה למפתח, כדי שתוגדר באפליקציה.</li>
        <li>הסיסמה ההתחלתית בגיליון היא 1234. החליפו אותה מיד בטופס "שינוי סיסמת מנהל" שבעמוד הזה.</li>
      </ol>
      <p className="mt-2 muted">המיילים של הנרשמים נשמרים רק בגיליון שלכם.</p>
      <button type="button" className="btn-ghost mt-2" onClick={async () => setCopied(await copyText(APPS_SCRIPT))}><Copy className="h-4 w-4" /> {copied ? 'הקוד הועתק' : 'העתקת קוד ה-Apps Script'}</button>
    </details>
  )
}

function PassForm({ pass, onChanged }: { pass: string; onChanged: (p: string) => void }) {
  const [p0, setP0] = useState(''), [p1, setP1] = useState(''), [p2, setP2] = useState('')
  const [msg, setMsg] = useState<[string, boolean]>(['', false])
  const submit = async () => {
    if (p1.length < 4) return setMsg(['הסיסמה החדשה צריכה לכלול לפחות 4 תווים', false])
    if (p1 !== p2) return setMsg(['אימות הסיסמה אינו תואם', false])
    if (p0 !== pass) return setMsg(['הסיסמה הנוכחית שגויה', false])
    setMsg(['שומר...', true])
    const r = await postSheet({ action: 'setpass', pass: p0, newpass: p1 })
    if (!r?.ok) return setMsg(['לא ניתן לעדכן את הסיסמה בגיליון. בדקו את החיבור ונסו שוב.', false])
    onChanged(p1); setP0(''); setP1(''); setP2(''); setMsg(['✓ הסיסמה הוחלפה', true])
  }
  return (
    <form className={`${box} max-w-md space-y-2`} onSubmit={(e) => { e.preventDefault(); void submit() }}>
      <label className="block text-sm font-semibold" htmlFor="pw0">סיסמה נוכחית</label><input id="pw0" className={input} type="password" autoComplete="current-password" value={p0} onChange={(e) => setP0(e.target.value)} required />
      <label className="block text-sm font-semibold" htmlFor="pw1">סיסמה חדשה</label><input id="pw1" className={input} type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} required />
      <label className="block text-sm font-semibold" htmlFor="pw2">אימות הסיסמה החדשה</label><input id="pw2" className={input} type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} required />
      <p role="alert" className={`min-h-[1.25rem] text-sm font-semibold ${msg[1] ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600'}`}>{msg[0]}</p>
      <button className="btn-primary" type="submit"><Lock className="h-4 w-4" /> שמירת הסיסמה</button>
      <p className="text-xs muted">הסיסמה נשמרת בגיליון, ותקפה בכל המכשירים.</p>
    </form>
  )
}

type UState = 'new' | 'act' | 'idle'
const USTATE: Record<UState, [string, string]> = {
  new: ['חדש', 'bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200'],
  act: ['פעיל', 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200'],
  idle: ['לא פעיל', 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300'],
}

function UserLog({ u, onClose }: { u: UserRow; onClose: () => void }) {
  const L = u.log, n = L.length
  return (
    <div className="rounded-xl bg-teal-900/[.04] p-3 dark:bg-white/5">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <b>יומן הכניסות של {u.name || u.email}</b>
        <span className="text-xs muted">({n === 1 ? 'כניסה אחת' : `${n} כניסות`}, האחרונה למעלה)</span>
        <button type="button" className={`ms-auto text-sm ${linkBtn}`} onClick={onClose}>סגירה</button>
      </div>
      <ol className="space-y-1.5 text-sm">
        {L.slice().reverse().map((x, j) => (
          <li key={j} className="flex flex-wrap items-center gap-1.5">
            <span className="w-6 text-xs muted">{n - j}</span>
            <span><b dir="ltr">{dt(x.t)}</b> · יום {WD[new Date(x.t).getDay()]} · <span dir="ltr">{hm(x.t)}</span></span>
            <span className="rounded-full bg-white px-2 py-0.5 text-xs dark:bg-white/10">{x.g ? 'כניסה עם Google' : 'כבר מחובר'}</span>
            <span className="rounded-full bg-white px-2 py-0.5 text-xs dark:bg-white/10">{x.icon ? 'מהאייקון במסך הבית' : 'מהדפדפן'}</span>
            <span className="rounded-full bg-white px-2 py-0.5 text-xs dark:bg-white/10">{x.dev || 'מכשיר לא ידוע'}</span>
          </li>
        ))}
        {!n && <li className="muted">אין רשומות.</li>}
      </ol>
    </div>
  )
}

function Users({ users, remote, onDelete }: { users: UserRow[]; remote: boolean; onDelete: (ems: string[]) => void }) {
  const [f, setF] = useState<'all' | UState>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const now = Date.now()
  const ustate = (u: UserRow): UState => now - u.first < 7 * DAY ? 'new' : now - u.last < 14 * DAY ? 'act' : 'idle'
  const in7 = new Set([...Array(7)].map((_, i) => todayKey(new Date(now - i * DAY))))
  const in30 = new Set([...Array(30)].map((_, i) => todayKey(new Date(now - i * DAY))))
  const shown = users.filter((u) => (f === 'all' || ustate(u) === f) && (!q || `${u.email} ${u.name}`.toLowerCase().includes(q.toLowerCase())))
  const idle = users.filter((u) => ustate(u) === 'idle')
  const flash = (t: string) => { setNote(t); setTimeout(() => setNote(''), 2500) }
  const csv = () => {
    if (!shown.length) return flash('אין נרשמים להורדה')
    const qq = (v: unknown) => '"' + String(v).replace(/"/g, '""') + '"'
    const body = '\ufeff' + [['אימייל', 'שם', 'כניסה ראשונה', 'כניסה אחרונה', 'מספר כניסות'].map(qq).join(','),
      ...shown.map((u) => [u.email, u.name, fmtDay(u.firstDay), fmtTime(u.last), u.count].map(qq).join(','))].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' })); a.download = `vitaguide-users-${todayKey()}.csv`
    document.body.appendChild(a); a.click(); a.remove(); flash('הקובץ ירד')
  }
  return (
    <section aria-labelledby="users-h" className="space-y-3">
      <h2 id="users-h" className={h2}>נרשמים</h2>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Kpi n={users.length} t="נרשמו בסך הכול" />
        <Kpi n={users.filter((u) => in7.has(u.firstDay)).length} t="נרשמו ב-7 הימים האחרונים" />
        <Kpi n={users.filter((u) => in30.has(u.firstDay)).length} t="נרשמו ב-30 הימים האחרונים" />
      </div>
      <div className={`${box} space-y-3`}>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <span className="mb-1 block text-xs font-semibold muted">הצגה</span>
            <div className="flex flex-wrap gap-1" role="group" aria-label="סינון נרשמים">
              {([['all', 'הכול'], ['new', 'חדשים'], ['act', 'פעילים'], ['idle', 'לא פעילים']] as const).map(([k, l]) => (
                <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ${f === k ? 'bg-teal-700 text-white' : 'bg-teal-900/5 dark:bg-white/10'}`}>
                  {l} <span className="opacity-75">{k === 'all' ? users.length : users.filter((u) => ustate(u) === k).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="min-w-[12rem] flex-1">
            <label className="mb-1 block text-xs font-semibold muted" htmlFor="usq">חיפוש לפי אימייל</label>
            <input id="usq" className={input} type="search" dir="auto" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-amber-900/5 dark:bg-white/5"><tr><th className={th}>אימייל</th><th className={th}>שם</th><th className={th}>כניסה ראשונה</th><th className={th}>כניסה אחרונה</th><th className={th}>מצב</th></tr></thead>
            <tbody>
              {shown.map((u) => {
                const st = ustate(u)
                return (
                  <Fragment key={u.email}>
                    <tr className={row}>
                      <td className="p-2" dir="ltr">{u.email}</td>
                      <td className="p-2">{u.name}</td>
                      <td className={td}>{dt(u.first)}</td>
                      <td className={td}>
                        <span dir="ltr">{dt(u.last)}, {hm(u.last)}</span>{' '}
                        <button type="button" className={`text-xs ${linkBtn}`} aria-expanded={open === u.email} onClick={() => setOpen(open === u.email ? null : u.email)}>({u.count === 1 ? 'כניסה אחת' : `${u.count} כניסות`})</button>
                      </td>
                      <td className="p-2 whitespace-nowrap">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${USTATE[st][1]}`}>{USTATE[st][0]}</span>
                        {remote && st === 'idle' && <button type="button" className="ms-1 align-middle text-rose-600" title="מחיקת הנרשם" aria-label={`מחיקת ${u.email}`} onClick={() => onDelete([u.email])}><Trash2 className="inline h-4 w-4" /></button>}
                      </td>
                    </tr>
                    {open === u.email && <tr><td colSpan={5} className="p-2"><UserLog u={u} onClose={() => setOpen(null)} /></td></tr>}
                  </Fragment>
                )
              })}
              {!users.length && <tr><td colSpan={5} className="p-3 text-center muted">עדיין אין נרשמים.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm muted">{shown.length} נרשמים</p>
          <span role="status" className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{note}</span>
          <div className="ms-auto flex flex-wrap gap-2">
            <button type="button" className="btn-ghost text-sm" onClick={async () => { if (!shown.length) return flash('אין מיילים להעתקה'); flash(await copyText(shown.map((u) => u.email).join(', ')) ? 'המיילים הועתקו' : 'ההעתקה נכשלה') }}><Copy className="h-4 w-4" /> העתקת המיילים</button>
            <button type="button" className="btn-ghost text-sm" onClick={csv}><Download className="h-4 w-4" /> הורדה לאקסל (CSV)</button>
            {remote && idle.length > 0 && <button type="button" className="btn-ghost text-sm text-rose-600" onClick={() => onDelete(idle.map((u) => u.email))}><Trash2 className="h-4 w-4" /> מחיקת כל הלא פעילים ({idle.length})</button>}
          </div>
        </div>
        <p className="text-xs muted">חדש: נרשם ב-7 הימים האחרונים. פעיל: נכנס ב-14 הימים האחרונים. לא פעיל: לא נכנס יותר משבועיים.</p>
      </div>
    </section>
  )
}

export default function Stats() {
  const nav = useNavigate()
  const [pass, setPass] = useState(getPass)
  const [remote, setRemote] = useState<Remote | null>(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [at, setAt] = useState(Date.now())
  const [admin, setAdminState] = useState(isAdmin)

  const load = useCallback(async () => {
    if (!STATS_URL || !pass) return
    setLoading(true); setErr('')
    const r = await fetchRemote(pass).catch(() => null)
    setLoading(false); setAt(Date.now())
    if (r?.ok) setRemote(r)
    else if (r?.error === 'bad') { savePass(null); setPass('') }
    else setErr('לא ניתן להתחבר לגיליון הסטטיסטיקה. מוצגים נתוני המכשיר הזה בלבד.')
  }, [pass])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!remote) void load() }, [load, remote])

  const connected = !!remote?.ok
  const events: Ev[] = useMemo(() => (connected ? remote!.events ?? [] : localEvents()), [connected, remote])
  const A = useMemo(() => aggregate(events), [events])

  if (!pass) return <AdminLogin onDone={(p, r) => { savePass(p); setAdminDevice(true); setAdminState(true); if (r) setRemote(r); setPass(p) }} />

  const del = async (ems: string[]) => {
    const msg = ems.length === 1 ? `למחוק את הנרשם ${ems[0]}?` : `למחוק ${ems.length} נרשמים לא פעילים?`
    if (!confirm(msg + '\n\nיימחקו מהגיליון רשומות הכניסה שלהם. נתוני הצפייה האנונימיים נשארים. אם הנרשם ייכנס שוב, הוא יופיע שוב כנרשם חדש.\n\nאי אפשר לבטל את המחיקה.')) return
    const r = await postSheet({ action: 'deluser', pass, emails: ems })
    if (!r?.ok) { alert('המחיקה נכשלה. נסו שוב.'); return }
    void load()
  }
  const exit = () => { savePass(null); setToken(null); nav('/about') }

  const header = (
    <header className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold"><BarChart3 className="h-6 w-6 text-teal-600" /> סטטיסטיקה - נתוני שימוש</h1>
        {connected && <p className="text-sm muted">נתונים מ-{fmtDay(todayKey(new Date(A.first)))} ועד היום · עודכן {fmtTime(at)}</p>}
      </div>
      {STATS_URL && <button type="button" className="btn-ghost text-sm" onClick={() => void load()} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> רענון</button>}
    </header>
  )
  const adminBar = admin
    ? <p className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">✓ המכשיר הזה מזוהה כמכשיר מנהל: הכניסות שלך ממנו לא נספרות. <button type="button" className={linkBtn} onClick={() => { setAdminDevice(false); setAdminState(false) }}>ביטול הסימון</button></p>
    : <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">המכשיר הזה אינו מסומן כמכשיר מנהל, והפעילות ממנו נספרת. <button type="button" className={linkBtn} onClick={() => { setAdminDevice(true); setAdminState(true) }}>סימון כמכשיר מנהל</button></p>
  const footer = (
    <div className="flex flex-wrap gap-2">
      <Link to="/" className="btn-ghost">לאפליקציה</Link>
      {connected && <button type="button" className="btn-ghost text-sm" onClick={() => void copyText(JSON.stringify({ events }, null, 1))}><Copy className="h-4 w-4" /> העתקת הנתונים (JSON)</button>}
      <button type="button" className="btn-ghost ms-auto text-sm" onClick={exit}><LogOut className="h-4 w-4" /> יציאה ממצב מנהל</button>
    </div>
  )

  // הגיליון עוד לא חובר: הוראות חיבור, ובינתיים נתוני GoatCounter
  if (!STATS_URL || (!connected && !loading)) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        {header}
        {adminBar}
        <p className="rounded-xl bg-sky-50 p-3 text-sm dark:bg-sky-400/10">{err || 'גיליון הסטטיסטיקה עוד לא חובר. אחרי החיבור יוצגו כאן כל הנתונים, כולל הנרשמים (מי שנכנס עם Google). בינתיים מוצגים נתוני המבקרים מ-GoatCounter.'}</p>
        <SheetHelp connected={false} open />
        <StatsGoat />
        {footer}
      </div>
    )
  }
  if (!connected) return <div className="mx-auto max-w-4xl space-y-4">{header}<p className="muted">טוען נתונים…</p></div>

  const today = todayKey()
  const days30 = [...Array(30)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return todayKey(d) })
  const in30 = new Set(days30)
  const T = A.D[today] ?? emptyDay()
  const allOpens = Object.values(A.D).reduce((a, v) => a + v.opens, 0)
  const allInst = Object.values(A.D).reduce((a, v) => a + v.inst, 0)
  const users = Object.values(A.users).sort((a, b) => b.first - a.first)
  const nDev = Object.keys(A.devs).length
  const srcRows = Object.entries(A.srcDev).map(([s, ds]) => [s, ds.filter((d) => d === today).length, ds.filter((d) => in30.has(d)).length, ds.length] as const).sort((a, b) => b[3] - a[3])
  const srcMax = Math.max(1, ...srcRows.map((r) => r[3]))
  const visMax = Math.max(1, ...days30.map((d) => A.D[d]?.vis.size ?? 0))
  const firstDay = todayKey(new Date(A.first))

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {header}
      {adminBar}
      <p className="rounded-xl bg-sky-50 p-3 text-sm dark:bg-sky-400/10">מחובר לגיליון הסטטיסטיקה: מוצגים נתוני כל המשתמשים מכל המכשירים.{remote?.sheet && <> <a className={linkBtn} href={remote.sheet} target="_blank" rel="noopener">פתיחת הגיליון</a></>}</p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <Kpi n={nDev} t="מבקרים (מכשירים)" s="מכשירים שונים שפתחו את האפליקציה" />
        <Kpi n={allInst} t="התקנות" s="התקינו, או פתחו מהאייקון במסך הבית" />
        <Kpi n={users.length} t="נרשמו" s="נכנסו עם Google בפעם הראשונה" />
        <Kpi n={allOpens} t="פתיחות" s="סך כל הכניסות לאפליקציה" />
      </div>

      <h2 className={h2}>היום</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <Kpi n={T.vis.size} t="מבקרים היום" /><Kpi n={T.neu} t="מבקרים חדשים" /><Kpi n={T.inst} t="התקנות חדשות" /><Kpi n={T.opens} t="פתיחות" />
      </div>

      <h2 className={h2}>מאיפה הגיעו מבקרים חדשים</h2>
      <div className={`${box} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead className="bg-amber-900/5 dark:bg-white/5"><tr><th className={th}>מקור</th><th className={th}>היום</th><th className={th}>30 יום</th><th className={th}>מההתחלה</th><th className={th}>אחוז</th></tr></thead>
          <tbody>
            {srcRows.map((r) => (
              <tr key={r[0]} className={row}><td className="p-2">{SRC_HE[r[0]] ?? r[0]}</td><td className={td}>{r[1]}</td><td className={td}>{r[2]}</td><td className={td}><Bar v={r[3]} m={srcMax} /> {r[3]}</td><td className={td}>{Math.round((r[3] / Math.max(1, nDev)) * 100)}%</td></tr>
            ))}
            {!srcRows.length && <tr><td colSpan={5} className="p-3 muted">אין נתונים עדיין.</td></tr>}
          </tbody>
        </table>
        <p className="mt-2 text-xs muted">טיפ: כשמשתפים קישור, הוסיפו לו ‎?src=facebook‎ (או כל שם אחר), כך: <span dir="ltr">https://sofer770.github.io/vitaguide/?src=facebook</span></p>
      </div>

      <h2 className={h2}>30 הימים האחרונים</h2>
      <div className={`${box} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead className="bg-amber-900/5 dark:bg-white/5"><tr><th className={th}>תאריך</th><th className={th}>מבקרים</th><th className={th}>חדשים</th><th className={th}>פתיחות</th><th className={th}>מהאייקון</th><th className={th}>התקנות</th><th className={th}>נרשמו</th></tr></thead>
          <tbody>
            {days30.filter((d) => d >= firstDay).map((d) => {
              const x = A.D[d] ?? emptyDay()
              return (
                <tr key={d} className={`${row} ${d === today ? 'bg-emerald-50 dark:bg-emerald-400/10' : ''}`}>
                  <td className={td}>{fmtDay(d)}</td><td className={td}><Bar v={x.vis.size} m={visMax} /> {x.vis.size}</td><td className={td}>{x.neu}</td><td className={td}>{x.opens}</td><td className={td}>{x.icon}</td><td className={td}>{x.inst}</td><td className={td}>{x.reg}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-relaxed muted"><b>איך סופרים:</b> כל מכשיר מקבל מזהה אקראי ואנונימי. לא נשמרות כתובות IP. "מבקר" הוא מכשיר שפתח את האפליקציה. "פתיחה" נספרת לכל היותר פעם ב-10 דקות לכל מכשיר. "התקנה" היא הפעם הראשונה שמכשיר פתח את האפליקציה מהאייקון במסך הבית (או אישר התקנה). "מקור" נקבע בביקור הראשון של המכשיר: לפי הקישור (למשל ‎?src=facebook‎) או לפי האתר שממנו הגיעו. וואטסאפ והודעות לא מוסרים את המקור, ולכן נספרים כ"קישור ישיר". "נרשמו" הם מי שנכנס עם Google בפעם הראשונה באותו יום. מכשירי מנהל לא נספרים.</p>

      <Users users={users} remote={connected} onDelete={(e) => void del(e)} />

      <h2 className={h2}>שימוש בתוכן</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <div className={box}><h3 className="mb-2 font-bold">עמודים פופולריים</h3><Bars rows={top(A.views)} label={(k) => RN[k] ?? k} /></div>
        <div className={box}><h3 className="mb-2 font-bold">פריטים ומדריכים נצפים ביותר</h3><Bars rows={top(A.items)} label={(k) => <Link className="hover:underline" to={k.startsWith('g:') ? `/guides/${k.slice(2)}` : `/item/${k}`}>{itemName(k)}</Link>} /></div>
        <div className={box}><h3 className="mb-2 font-bold">חיפושים נפוצים</h3><Bars rows={top(A.searches)} label={(k) => k} /></div>
        <div className={box}><h3 className="mb-1 font-bold">חיפושים ללא תוצאות</h3><p className="mb-2 text-xs muted">רעיונות לתוכן חדש</p><Bars rows={top(A.misses)} label={(k) => k} /></div>
        <div className={box}><h3 className="mb-2 font-bold">פעולות</h3><Bars rows={top(A.acts, 20)} label={(k) => ACT_HE[k] ?? k} /></div>
        <div className={box}><h3 className="mb-2 font-bold">סוגי מכשירים</h3><Bars rows={top(A.devTypes)} label={(k) => k} /></div>
      </div>

      <h2 className={`${h2} flex items-center gap-2`}><Lock className="h-5 w-5" /> שינוי סיסמת מנהל</h2>
      <PassForm pass={pass} onChanged={(p) => { savePass(p); setPass(p) }} />

      <SheetHelp connected />
      {footer}
    </div>
  )
}
