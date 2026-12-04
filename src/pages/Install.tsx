// מדריך התקנה מלא לפי מערכת הפעלה, בחינם
import type { ReactNode } from 'react'
import { Download, Smartphone, Monitor, Tablet, Apple, CheckCircle2 } from 'lucide-react'
import { PageHeader } from '../components/ui'
import InstallButton, { APK_URL, useApkAvailable } from '../components/InstallButton'
import { useInstall } from '../lib/install'
import { trackEvent } from '../lib/analytics'

function Card({ icon, title, children, highlight }: { icon: ReactNode; title: string; children: ReactNode; highlight?: boolean }) {
  return (
    <section className={`card p-5 ${highlight ? 'ring-2 ring-teal-500' : ''}`}>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">{icon} {title}</h2>
      <div className="space-y-2 text-[15px] leading-relaxed">{children}</div>
    </section>
  )
}
const Steps = ({ list }: { list: ReactNode[] }) => (
  <ol className="space-y-2">{list.map((s, i) => <li key={i} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-teal-600 text-xs font-bold text-white">{i + 1}</span><span>{s}</span></li>)}</ol>
)

export default function Install() {
  const inst = useInstall()
  const apk = useApkAvailable()
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="מדריך התקנה" subtitle="כל אפשרויות ההתקנה כאן חינמיות לחלוטין" icon={<Download className="h-6 w-6" />} />
      {inst.installed ? (
        <p className="card flex items-center gap-2 p-4 font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="h-5 w-5" /> האפליקציה כבר מותקנת ופועלת כאפליקציה במכשיר זה.</p>
      ) : <InstallButton />}

      <Card icon={<Apple className="h-5 w-5" />} title="אייפון ואייפד" highlight={inst.isIOS}>
        <Steps list={[<>פותחים את כתובת האפליקציה ב-<b>Safari</b>.</>, <>מקישים על <b>שיתוף</b> (ריבוע עם חץ למעלה).</>, <>בוחרים <b>"הוספה למסך הבית"</b> ← <b>"הוסף"</b>.</>, 'האייקון מופיע במסך הבית; האפליקציה נפתחת במסך מלא ועובדת גם ללא אינטרנט.']} />
        <p className="text-sm muted">באייפון אין צורך בחשבון מפתח של אפל ואין עלות. הפצה דרך ה-App Store מחייבת חשבון Apple Developer בתשלום שנתי, והיא אופציונלית בלבד.</p>
      </Card>

      <Card icon={<Smartphone className="h-5 w-5" />} title="טלפון אנדרואיד" highlight={inst.isAndroid}>
        <h3 className="font-bold">אפשרות א' – התקנה מהדפדפן (מומלץ)</h3>
        <Steps list={[<>פותחים את הכתובת ב-<b>Chrome</b>.</>, <>לוחצים על כפתור ההתקנה בדף הבית, או בתפריט ⋮ בוחרים <b>"התקנת אפליקציה"</b>.</>, 'מאשרים. האפליקציה מופיעה במגירת האפליקציות.']} />
        <h3 className="pt-2 font-bold">אפשרות ב' – קובץ APK</h3>
        {apk ? (
          <Steps list={[<><a href={APK_URL} download onClick={() => trackEvent('apk-download', 'הורדת APK')} className="font-semibold text-teal-700 underline dark:text-teal-300">מורידים את קובץ ה-APK</a>.</>, <>פותחים את הקובץ. אם מופיעה אזהרה, מאשרים <b>"התקנה ממקורות לא ידועים"</b> עבור הדפדפן.</>, 'מתקינים ופותחים.']} />
        ) : (
          <p className="text-sm muted">קובץ APK עדיין לא פורסם באתר זה. בינתיים ההתקנה מהדפדפן (אפשרות א') נותנת חוויה זהה, כולל עבודה ללא אינטרנט.</p>
        )}
        <p className="text-sm muted">מתקינים פעם אחת בלבד: האפליקציה מתעדכנת לבד, בלי להוריד ולהתקין מחדש.</p>
        <p className="text-sm muted">הפצה ב-Google Play מחייבת תשלום חד-פעמי לחשבון מפתח והיא אופציונלית.</p>
      </Card>

      <Card icon={<Monitor className="h-5 w-5" />} title="מחשב (Windows / Mac / Linux)">
        <Steps list={[<>פותחים ב-<b>Chrome</b> או <b>Edge</b>.</>, <>לוחצים על סמל ההתקנה <Download className="inline h-4 w-4" /> בצד שורת הכתובת, או בתפריט: Chrome ⋮ ← "העברה, שמירה ושיתוף" ← "התקנת הדף כאפליקציה"; Edge … ← "אפליקציות" ← "התקן אתר זה כאפליקציה".</>, 'האפליקציה נפתחת בחלון נפרד ומופיעה בתפריט התחל / Launchpad.']} />
        <p className="text-sm muted">ב-Mac אפשר גם דרך Safari 17 ומעלה: תפריט "קובץ" ← "הוספה ל-Dock". Firefox במחשב אינו תומך בהתקנת אפליקציות רשת.</p>
      </Card>

      <Card icon={<Tablet className="h-5 w-5" />} title="טאבלט">
        <p>אייפד: כמו באייפון (Safari ← שיתוף ← הוספה למסך הבית). טאבלט אנדרואיד: כמו בטלפון אנדרואיד (Chrome ← התקנת אפליקציה).</p>
      </Card>

      <Card icon={<CheckCircle2 className="h-5 w-5 text-emerald-500" />} title="אחרי ההתקנה">
        <ul className="space-y-1">
          <li>• כל המאגר נשמר במכשיר ונגיש גם ללא חיבור לאינטרנט.</li>
          <li>• כשיש גרסה חדשה מופיעה הודעה "גרסה חדשה זמינה" עם כפתור עדכון.</li>
          <li>• להסרה: לחיצה ארוכה על האייקון ← הסרה (כמו כל אפליקציה).</li>
        </ul>
      </Card>
    </div>
  )
}
