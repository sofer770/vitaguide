// אודות, מתודולוגיה, מקורות והגדרות
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Info, Moon, Sun, Trash2, ShieldCheck, Database, RefreshCw, Download, BarChart3, LogOut, UserRound } from 'lucide-react'
import { CONTENT_VERSION, EVIDENCE_META } from '../data'
import { useApp } from '../store/AppContext'
import { storage } from '../lib/storage'
import { isAdmin, setAdmin } from '../lib/analytics'
import { useShowEvidence, setShowEvidence } from '../lib/prefs'
import { useUser, logout } from '../lib/auth'
import { PageHeader, EvidenceBadge } from '../components/ui'
import { DISCLAIMER } from '../components/Layout'
import type { Evidence } from '../types/nutrient'

export default function About() {
  const { theme, toggleTheme, refresh } = useApp()
  const [cleared, setCleared] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const showEv = useShowEvidence()
  const user = useUser()
  // כניסת מנהל: 5 הקשות על "גרסת תוכן" פותחות את דף הסטטיסטיקה (והמכשיר עובר למצב מנהל שלא נספר)
  const nav = useNavigate()
  const [admin, setAdminState] = useState(isAdmin)
  const [taps, setTaps] = useState(0)
  const tapVersion = () => {
    const n = taps + 1
    if (n >= 5) { setAdmin(true); setAdminState(true); setTaps(0); nav('/stats') } else setTaps(n)
  }

  const clear = async () => {
    await storage.clearAll(); refresh(); setConfirm(false); setCleared(true)
    setTimeout(() => setCleared(false), 2500)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="אודות והגדרות" icon={<Info className="h-6 w-6" />} />
      <button type="button" onClick={tapVersion} className="-mt-4 block text-sm muted" aria-label={`גרסת תוכן ${CONTENT_VERSION}`}>גרסת תוכן {CONTENT_VERSION}</button>
      {admin && (
        <div role="status" className="rounded-xl bg-violet-50 p-3 text-sm font-semibold text-violet-800 dark:bg-violet-400/10 dark:text-violet-200">
          <p>מצב מנהל פעיל: הכניסות מהמכשיר הזה לא נספרות בסטטיסטיקה.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to="/stats" className="btn-primary"><BarChart3 className="h-4 w-4" /> כניסה לסטטיסטיקה</Link>
            <button type="button" className="btn-ghost text-xs" onClick={() => { setAdmin(false); setAdminState(false) }}>ביטול מצב מנהל</button>
          </div>
        </div>
      )}

      {user && (
        <section id="account" className="card flex flex-wrap items-center gap-3 p-5" aria-labelledby="acc">
          {user.pic ? <img src={user.pic} alt="" referrerPolicy="no-referrer" className="h-12 w-12 rounded-full" /> : <UserRound className="h-10 w-10 text-teal-600" />}
          <div className="min-w-0 flex-1">
            <h2 id="acc" className="font-bold">{user.name || 'החשבון שלי'}</h2>
            <p className="truncate text-sm muted" dir="ltr">{user.email}</p>
          </div>
          <button type="button" className="btn-ghost" onClick={() => { logout(); nav('/') }}><LogOut className="h-4 w-4" /> התנתקות</button>
        </section>
      )}

      <section className="card border-s-4 border-amber-400 p-5" aria-labelledby="disc">
        <h2 id="disc" className="mb-2 flex items-center gap-2 font-bold"><ShieldCheck className="h-5 w-5 text-amber-500" /> הבהרה רפואית</h2>
        <p className="leading-relaxed">{DISCLAIMER}</p>
      </section>

      <section className="card p-5" aria-labelledby="settings">
        <h2 id="settings" className="mb-3 font-bold">הגדרות</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={toggleTheme} className="btn-ghost">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />} {theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}
          </button>
          <Link to="/install" className="btn-ghost"><Download className="h-5 w-5" /> מדריך התקנה</Link>
          <button type="button" onClick={() => location.reload()} className="btn-ghost"><RefreshCw className="h-5 w-5" /> טעינה מחדש</button>
          {!confirm ? (
            <button type="button" onClick={() => setConfirm(true)} className="btn-ghost text-rose-600"><Trash2 className="h-5 w-5" /> מחיקת נתונים שמורים</button>
          ) : (
            <span className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 text-sm dark:bg-rose-400/10">
              למחוק מועדפים, היסטוריה וחיפושים?
              <button type="button" onClick={clear} className="font-bold text-rose-700 dark:text-rose-300">כן, למחוק</button>
              <button type="button" onClick={() => setConfirm(false)} className="muted">ביטול</button>
            </span>
          )}
        </div>
        {cleared && <p role="status" className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">הנתונים נמחקו.</p>}
      </section>

      <section className="card p-5" aria-labelledby="method">
        <h2 id="method" className="mb-3 flex items-center gap-2 font-bold"><Database className="h-5 w-5 text-teal-600" /> הגישה שלנו</h2>
        <p className="leading-relaxed">VitaGuide נכתב מתוך גישת הבריאות הטבעית ההוליסטית של המרכז לבריאות טבעית. האדם נתפס כשלם אחד: גוף, תזונה, אורח חיים ונפש. ויטמינים, מינרלים ותוספים הם כלי תמיכה בתוך התמונה הרחבה, ולא תחליף לה.</p>
        <p className="mt-2 leading-relaxed">הגישה נשענת על עקרונות הבריאות הטבעית (ההיגיינה הטבעית), כפי שפיתח ד"ר הרברט שלטון והביא לישראל יצחק בן אורי: לגוף יכולת מובנית לרפא ולאזן את עצמו כשמספקים לו את התנאים הנכונים, כמו תזונה מתאימה, מנוחה ושינה, תנועה, אוויר צח, שמש ושקט נפשי. חוקי הטבע ופעולת הגוף הם נקודת המוצא, ותוסף הוא תמיכה זמנית ולא העיקר.</p>
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed">
          <li>• אין תזונה אחת ואין תוסף אחד שמתאימים לכולם. מה שמתאים לאדם אחד, או למצב בריאותי מסוים בתקופה מסוימת, לא בהכרח מתאים לאחר.</li>
          <li>• התוכן משלב את הידע של הרפואה הטבעית והמסורתית, את הניסיון הקליני בקליניקה, ואת ההבנה של תפקיד כל רכיב בגוף ושל האופן שבו הרכיבים משתלבים זה בזה.</li>
          <li>• ערכי הצריכה והגבולות העליונים (RDA, AI, UL) מובאים לפי הגופים הרשמיים (NASEM, NIH ODS, EFSA ומשרד הבריאות), כדי לשמור על מינון בטוח.</li>
          <li>• אזהרות בטיחות, אינטראקציות עם תרופות והתאמה להריון מופיעות תמיד, כי הן חשובות לכל מי שנוטל תוספים.</li>
          <li>• האפליקציה מיועדת ללימוד והעשרה. התאמה אישית נעשית בליווי מטפל, ונוטלי תרופות קבועות יתייעצו גם עם רופא או רוקח.</li>
        </ul>
        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-navy-900/[.03] p-3 text-sm dark:bg-white/5">
          <input type="checkbox" className="h-5 w-5 accent-teal-600" checked={showEv} onChange={(e) => setShowEvidence(e.target.checked)} />
          <span><b>הצגת דירוג מחקרי</b> (למעוניינים): מציג ליד כל שימוש ושילוב את רמת הראיות במחקר המדעי הקונבנציונלי.</span>
        </label>
        {showEv && (
          <ul className="mt-3 space-y-2">
            {(Object.keys(EVIDENCE_META) as Evidence[]).map((e) => (
              <li key={e} className="flex flex-wrap items-center gap-2 text-sm"><EvidenceBadge level={e} full /> <span className="muted">{EVIDENCE_META[e].desc}</span></li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5 text-sm leading-relaxed" aria-labelledby="privacy">
        <h2 id="privacy" className="mb-2 font-bold">פרטיות</h2>
        <ul className="space-y-1.5">
          <li>• הכניסה לאפליקציה היא עם חשבון Google. האפליקציה מקבלת מ-Google רק שם, כתובת מייל ותמונת פרופיל, לצורך זיהוי בלבד.</li>
          <li>• אין לאפליקציה גישה לתיבת הדואר, לקבצים או לאנשי הקשר שלך.</li>
          <li>• השם וכתובת המייל נשמרים אצל מפעיל האפליקציה (המרכז לבריאות טבעית) לצורך ניהול המשתמשים בלבד, ואינם מועברים לגורם אחר.</li>
          <li>• מועדפים, היסטוריית צפייה וחיפושים נשמרים במכשיר בלבד, ואפשר למחוק אותם בכל רגע.</li>
          <li>• לשיפור האפליקציה נאספת סטטיסטיקת שימוש: אילו עמודים נצפו, מה חיפשו, סוג המכשיר ומספר הפתיחות. לכל מכשיר מזהה אקראי. לא נעשה שימוש בעוגיות ולא נשמרות כתובות IP.</li>
        </ul>
      </section>
    </div>
  )
}
