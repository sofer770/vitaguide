// עדכון גרסה ללא התקנה מחדש: Service Worker בודק עדכונים בעלייה, כל שעה וכשהחיבור חוזר.
// כשיש גרסה חדשה (קוד או תוכן) – מוצגת הודעה עם כפתור "עדכון".
import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { RefreshCw, CheckCircle2, X } from 'lucide-react'

export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => navigator.onLine && reg.update().catch(() => {})
      setInterval(check, 60 * 60 * 1000)
      addEventListener('online', check)
    },
  })

  useEffect(() => {
    if (offlineReady) { const t = setTimeout(() => setOfflineReady(false), 5000); return () => clearTimeout(t) }
  }, [offlineReady, setOfflineReady])

  if (!needRefresh && !offlineReady) return null
  return (
    <div role="status" className="fixed inset-x-3 bottom-24 z-50 mx-auto max-w-md animate-fade-up md:bottom-6">
      <div className="card flex items-center gap-3 p-3.5 shadow-lift">
        {needRefresh ? <RefreshCw className="h-5 w-5 shrink-0 text-teal-600" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
        <p className="flex-1 text-sm">{needRefresh ? 'גרסה חדשה של VitaGuide זמינה (כולל עדכוני תוכן).' : 'האפליקציה נשמרה במכשיר וזמינה גם ללא אינטרנט.'}</p>
        {needRefresh && <button className="btn-primary px-3 py-2" onClick={() => updateServiceWorker(true)}>עדכון</button>}
        <button className="grid h-8 w-8 place-items-center rounded-full hover:bg-navy-900/5" aria-label="סגירה" onClick={() => { setNeedRefresh(false); setOfflineReady(false) }}><X className="h-4 w-4" /></button>
      </div>
    </div>
  )
}
