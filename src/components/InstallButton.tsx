// כפתור התקנה למסך הבית: טלפון, מחשב וטאבלט.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Smartphone, Monitor, Share, PlusSquare, CheckCircle2 } from 'lucide-react'
import { useInstall } from '../lib/install'
import { Modal } from './ui'
import { trackEvent } from '../lib/analytics'

export const APK_URL = 'downloads/VitaGuide.apk'

/** כפתור הורדת APK מוצג רק אם הקובץ באמת פורסם לצד האתר (בודק בשרת, לא מניח) */
export function useApkAvailable() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    if (!navigator.onLine) return
    fetch(APK_URL, { method: 'HEAD', cache: 'no-store' })
      .then((r) => setOk(r.ok && !(r.headers.get('content-type') ?? '').includes('text/html')))
      .catch(() => setOk(false))
  }, [])
  return ok
}

export default function InstallButton() {
  const inst = useInstall()
  const [help, setHelp] = useState<null | 'ios' | 'generic'>(null)
  const apk = useApkAvailable()
  if (inst.installed) return null

  const click = async () => {
    if (inst.canPrompt) {
      const r = await inst.prompt()
      if (r !== 'unavailable') return
    }
    trackEvent(inst.isIOS ? 'install-help-ios' : 'install-help-generic', inst.isIOS ? 'התקנה: נפתחו הוראות אייפון' : 'התקנה: נפתחו הוראות התקנה')
    setHelp(inst.isIOS ? 'ios' : 'generic')
  }

  return (
    <section className="card overflow-hidden" aria-labelledby="install-title">
      <div className="flex flex-col gap-4 bg-gradient-to-l from-teal-50 to-sage-50 p-5 dark:from-teal-400/10 dark:to-transparent sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <img src="icons/icon-192.png" alt="" className="h-14 w-14 rounded-2xl shadow-md" />
          <div>
            <h2 id="install-title" className="text-lg font-extrabold">התקנת VitaGuide</h2>
            <p className="text-sm muted">התקינו כאפליקציה – פתיחה מהירה ממסך הבית ועבודה גם ללא אינטרנט</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:ms-auto">
          <button type="button" onClick={click} className="btn-primary py-3 text-base">
            <Smartphone className="h-5 w-5" /> התקנה בטלפון
          </button>
          <button type="button" onClick={click} className="btn-ghost py-3 text-base">
            <Monitor className="h-5 w-5" /> התקנה במחשב / טאבלט
          </button>
        </div>
      </div>

      <Modal open={help === 'ios'} onClose={() => setHelp(null)} title="התקנה באייפון / אייפד">
        <ol className="space-y-3 text-sm">
          <li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-600 font-bold text-white">1</span><span>פתחו את האפליקציה בדפדפן <b>Safari</b> (בדפדפנים אחרים באייפון האפשרות עשויה להיות זמינה בתפריט השיתוף).</span></li>
          <li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-600 font-bold text-white">2</span><span>הקישו על כפתור <b>שיתוף</b> <Share className="inline h-4 w-4" /> בתחתית המסך (באייפד – למעלה).</span></li>
          <li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-600 font-bold text-white">3</span><span>גללו ובחרו <b>"הוספה למסך הבית"</b> <PlusSquare className="inline h-4 w-4" />, ואז <b>"הוסף"</b>.</span></li>
          <li className="flex gap-3"><CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-500" /><span>האייקון של VitaGuide יופיע במסך הבית והאפליקציה תיפתח במסך מלא.</span></li>
        </ol>
      </Modal>

      <Modal open={help === 'generic'} onClose={() => setHelp(null)} title="התקנת האפליקציה">
        <div className="space-y-4 text-sm">
          {inst.isAndroid && apk && (
            <a href={APK_URL} download onClick={() => trackEvent('apk-download', 'הורדת APK')} className="btn-primary w-full py-3 text-base">
              <Download className="h-5 w-5" /> הורדת קובץ התקנה לאנדרואיד (APK)
            </a>
          )}
          <div>
            <h3 className="mb-1 font-bold">טלפון אנדרואיד (Chrome)</h3>
            <p className="muted">תפריט ⋮ ← "התקנת אפליקציה" או "הוספה למסך הבית".</p>
          </div>
          <div>
            <h3 className="mb-1 font-bold">מחשב (Chrome / Edge)</h3>
            <p className="muted">לחצו על סמל ההתקנה <Download className="inline h-4 w-4" /> בשורת הכתובת, או תפריט ⋮ ← "התקנת VitaGuide". ב-Edge: תפריט … ← "אפליקציות" ← "התקן אתר זה כאפליקציה".</p>
          </div>
          <div>
            <h3 className="mb-1 font-bold">אייפון / אייפד</h3>
            <p className="muted">ב-Safari: שיתוף ← "הוספה למסך הבית".</p>
          </div>
          <p className="text-xs muted">אם האפשרות לא מופיעה, ייתכן שהאפליקציה כבר מותקנת, או שהדפדפן אינו תומך בהתקנה (למשל Firefox במחשב).</p>
          <Link to="/install" onClick={() => setHelp(null)} className="btn-ghost w-full">למדריך ההתקנה המלא</Link>
        </div>
      </Modal>
    </section>
  )
}
