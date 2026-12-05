// העדפות תצוגה. ברירת המחדל: גישה הוליסטית, בלי דירוג מחקרי.
import { useSyncExternalStore } from 'react'

const KEY = 'vg-show-evidence'
const EVT = 'vg-prefs'

export function getShowEvidence() {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}
export function setShowEvidence(on: boolean) {
  try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY) } catch { /* */ }
  window.dispatchEvent(new Event(EVT))
}
const subscribe = (cb: () => void) => { window.addEventListener(EVT, cb); window.addEventListener('storage', cb); return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', cb) } }
/** האם להציג את דירוג הראיות המחקרי (כבוי כברירת מחדל) */
export function useShowEvidence() {
  return useSyncExternalStore(subscribe, getShowEvidence, () => false)
}
