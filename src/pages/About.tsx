// אודות, מתודולוגיה, מקורות והגדרות
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Info, Moon, Sun, Trash2, ShieldCheck, Database, RefreshCw, Download, BarChart3 } from 'lucide-react'
import { items, guides, CONTENT_VERSION, EVIDENCE_META } from '../data'
import { useApp } from '../store/AppContext'
import { storage } from '../lib/storage'
import { isAdmin, setAdmin } from '../lib/analytics'
import { PageHeader, EvidenceBadge } from '../components/ui'
import { DISCLAIMER } from '../components/Layout'
import type { Evidence } from '../types/nutrient'

export default function About() {
  const { theme, toggleTheme, refresh } = useApp()
  const [cleared, setCleared] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const verified = items.filter((i) => i.status === 'verified').length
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
        <h2 id="method" className="mb-3 flex items-center gap-2 font-bold"><Database className="h-5 w-5 text-teal-600" /> מתודולוגיה ומקורות</h2>
        <p className="leading-relaxed">המאגר כולל {items.length} רכיבים ו-{guides.length} מדריכים. {verified} פריטים מבוססים על ערכים רשמיים מלאים; פריטים המסומנים "מידע חלקי" חסרים בהם ערכים רשמיים (למשל אין RDA לבורון).</p>
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed">
          <li>• ערכי צריכה (RDA/AI/UL): האקדמיות הלאומיות בארה"ב (NASEM) ו-NIH ODS, בהשוואה ל-EFSA האירופית ולמשרד הבריאות הישראלי.</li>
          <li>• יעילות תוספים: סקירות Cochrane, מטא-אנליזות ומחקרים מבוקרים גדולים (למשל VITAL, AREDS2, REDUCE-IT), שזיהוי ה-PubMed שלהם נבדק.</li>
          <li>• בטיחות צמחים ותוספים: NCCIH, LiverTox, ובמידת הצורך EFSA.</li>
          <li>• כל טענה שיווקית או מסורתית שלא נבדקה במחקר איכותי מסומנת "ראיות לא מספקות" ולא מוצגת כעובדה.</li>
          <li>• חלק מקישורי המקורות (NIH ODS, NCCIH, MedlinePlus, EFSA, משרד הבריאות) לא נבדקו אוטומטית בזמן הבנייה; הם מפנים לדפים הרשמיים הידועים, וכתובות עשויות להשתנות.</li>
        </ul>
        <h3 className="mb-2 mt-4 text-sm font-bold">סולם רמות הראיות</h3>
        <ul className="space-y-2">
          {(Object.keys(EVIDENCE_META) as Evidence[]).map((e) => (
            <li key={e} className="flex flex-wrap items-center gap-2 text-sm"><EvidenceBadge level={e} full /> <span className="muted">{EVIDENCE_META[e].desc}</span></li>
          ))}
        </ul>
      </section>

      <section className="card p-5 text-sm leading-relaxed" aria-labelledby="privacy">
        <h2 id="privacy" className="mb-2 font-bold">פרטיות</h2>
        <p>האפליקציה אינה אוספת מידע אישי ואינה דורשת הרשמה. מועדפים, היסטוריית צפייה וחיפושים נשמרים במכשיר בלבד (IndexedDB) ואפשר למחוק אותם בכל רגע.</p>
        <p className="mt-2">לשיפור האפליקציה נאספת סטטיסטיקת שימוש אנונימית בלבד (GoatCounter): אילו עמודים נצפו, סוג הדפדפן והמכשיר, מדינה, ומספר ההתקנות. לא נעשה שימוש בעוגיות, ולא נאסף מידע שמזהה אדם, כמו שם, כתובת IP מלאה או מילות חיפוש.</p>
      </section>
    </div>
  )
}
