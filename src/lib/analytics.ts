// סטטיסטיקה אנונימית עם GoatCounter (חינם, ללא עוגיות, ללא מידע אישי).
// לוח הבקרה: https://<GC_CODE>.goatcounter.com
// נספרים: צפיות בעמודים (כולל ניווט פנימי), והתקנות/פתיחות כאירועים.
// לא נשלחים: מועדפים, היסטוריה, מילות חיפוש או כל מידע מזהה.

/** הקוד שנבחר בהרשמה ל-GoatCounter. ריק = הסטטיסטיקה כבויה. */
export const GC_CODE = 'vitaguide'

type GC = { count: (v: { path: string; title?: string; event?: boolean }) => void }
declare global { interface Window { goatcounter?: GC & { no_onload?: boolean } } }

const queue: Parameters<GC['count']>[0][] = []
let loaded = false

// ---- מצב מנהל: המכשיר הזה לא נספר ----
// הפעלה: פתיחת הכתובת עם ?stats=off (ביטול: ?stats=on), או 5 הקשות על "גרסת תוכן" בעמוד "אודות".
const ADMIN_KEY = 'vg-admin-no-stats'
export function isAdmin() {
  try { return localStorage.getItem(ADMIN_KEY) === '1' } catch { return false }
}
export function setAdmin(on: boolean) {
  try { if (on) localStorage.setItem(ADMIN_KEY, '1'); else localStorage.removeItem(ADMIN_KEY) } catch { /* */ }
}
function applyStatsParam() {
  try {
    const u = new URL(location.href)
    const v = u.searchParams.get('stats')
    if (v !== 'off' && v !== 'on') return
    setAdmin(v === 'off')
    u.searchParams.delete('stats')
    history.replaceState(history.state, '', u.pathname + u.search + u.hash)
    sessionStorage.setItem('vg-admin-msg', v)
  } catch { /* */ }
}

function enabled() {
  if (!GC_CODE || isAdmin()) return false
  const h = location.hostname
  return h !== 'localhost' && h !== '127.0.0.1' && !h.endsWith('.local')
}

export function initAnalytics() {
  applyStatsParam()
  if (!enabled() || loaded) return
  loaded = true
  window.goatcounter = { no_onload: true } as Window['goatcounter']
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://gc.zgo.at/count.js'
  s.dataset.goatcounter = `https://${GC_CODE}.goatcounter.com/count`
  s.onload = () => { while (queue.length) send(queue.shift()!) }
  document.head.appendChild(s)
}

function send(v: Parameters<GC['count']>[0]) {
  try {
    if (window.goatcounter?.count) window.goatcounter.count(v)
    else queue.push(v)
  } catch { /* הסטטיסטיקה לעולם לא תפריע לאפליקציה */ }
}

/** צפייה בעמוד (נקרא בכל מעבר עמוד) */
export function trackPage(path: string, title?: string) {
  if (!enabled()) return
  send({ path, title })
}

/** אירוע: התקנה, פתיחה כאפליקציה, הורדת APK, לחיצה על וואטסאפ ועוד */
export function trackEvent(name: string, title?: string) {
  if (!enabled()) return
  send({ path: name, title: title ?? name, event: true })
}
