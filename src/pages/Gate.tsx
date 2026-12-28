// מסך הכניסה: הכניסה לאפליקציה היא עם חשבון Google בלבד (כמו ב"צמחי מרפא")
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, GitCompareArrows, Heart, Copy } from 'lucide-react'
import { inAppBrowser, loadGSI } from '../lib/auth'
import { platform } from '../lib/install'
import { items } from '../data'
import Footer from '../components/Footer'

export default function Gate() {
  const btn = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  const inApp = inAppBrowser()
  const url = location.origin + location.pathname + location.search

  useEffect(() => {
    if (inApp) return
    void loadGSI().then((ok) => {
      const el = btn.current
      if (!el) return
      if (!ok) { setFailed(true); return }
      try {
        window.google!.accounts.id.renderButton(el, { theme: 'filled_blue', size: 'large', text: 'continue_with', shape: 'pill', locale: 'he', width: Math.min(320, el.clientWidth || 320) })
        window.google!.accounts.id.prompt()
      } catch { setFailed(true) }
    })
  }, [inApp])

  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true) } catch { /* */ } }
  const ua = navigator.userAgent
  const appName = /Instagram/i.test(ua) ? 'אינסטגרם' : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) ? 'פייסבוק' : 'האפליקציה הזו'

  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f8f7] dark:bg-navy-950">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        <img src="icons/icon-192.png" alt="" className="h-24 w-24 rounded-3xl shadow-lg" />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">VitaGuide</h1>
        <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">ויטמינים, מינרלים ותוספי תזונה</p>
        <p className="mt-3 leading-relaxed text-navy-700 dark:text-slate-300">המדריך המקיף בעברית לוויטמינים, מינרלים ותוספי תזונה: תפקיד בגוף, מקורות במזון, מינונים, שילובים ואזהרות בטיחות.</p>
        <ul className="mt-4 w-full space-y-2 text-start text-sm">
          <li className="flex items-center gap-2 rounded-xl bg-white/70 p-2.5 dark:bg-white/5"><Search className="h-5 w-5 shrink-0 text-teal-600" /> {items.length} ויטמינים, מינרלים ותוספים עם חיפוש מהיר</li>
          <li className="flex items-center gap-2 rounded-xl bg-white/70 p-2.5 dark:bg-white/5"><GitCompareArrows className="h-5 w-5 shrink-0 text-teal-600" /> השוואה, שילובים מומלצים ושילובים שכדאי להימנע מהם</li>
          <li className="flex items-center gap-2 rounded-xl bg-white/70 p-2.5 dark:bg-white/5"><Heart className="h-5 w-5 shrink-0 text-teal-600" /> מועדפים והיסטוריה אישית</li>
        </ul>

        {inApp ? (
          <div className="mt-6 w-full rounded-2xl border-s-4 border-amber-400 bg-amber-50 p-4 text-start text-sm leading-relaxed dark:bg-amber-400/10">
            <h2 className="mb-1 font-bold">פתחו את הקישור בדפדפן</h2>
            <p>הכניסה עם Google לא עובדת בתוך {appName}. {platform.isIOS() ? <>לחצו על שלוש הנקודות (⋯) בפינת המסך ובחרו <b>"פתיחה בדפדפן"</b> או <b>"Open in Safari"</b>.</> : <>לחצו על הכפתור, או על שלוש הנקודות (⋮) בפינת המסך ובחרו <b>"פתיחה בדפדפן"</b>.</>}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {platform.isAndroid() && <a className="btn-primary" href={`intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;end`}>פתיחה ב-Chrome</a>}
              <button type="button" className="btn-ghost" onClick={copy}><Copy className="h-4 w-4" /> {copied ? 'הקישור הועתק' : 'העתקת הקישור'}</button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-6 font-semibold">כניסה מהירה עם חשבון Google, בלחיצה אחת:</p>
            <div ref={btn} className="mt-3 flex min-h-[48px] w-full max-w-[320px] justify-center" />
            {failed && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">לא ניתן לטעון כרגע את הכניסה של Google. בדקו את החיבור לאינטרנט ו<button type="button" className="font-bold underline" onClick={() => location.reload()}>נסו שוב</button>.</p>}
          </>
        )}

        <p className="mt-5 text-xs leading-relaxed muted">מ-Google מתקבלים רק השם, כתובת המייל ותמונת הפרופיל, לצורך זיהוי בלבד. אין לאפליקציה גישה לתיבת הדואר, לקבצים או לאנשי הקשר.</p>
        <p className="mt-2 text-sm"><Link to="/about" className="text-teal-700 underline dark:text-teal-300">אודות ופרטיות</Link></p>
      </main>
      <Footer />
    </div>
  )
}
