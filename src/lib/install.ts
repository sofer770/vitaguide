// ניהול התקנת האפליקציה: לכידת אירוע beforeinstallprompt (Chrome / Edge / Android),
// זיהוי iOS (התקנה ידנית דרך Safari), זיהוי מצב מותקן (standalone) והרצה בתוך אפליקציית Capacitor.
import { useEffect, useState } from 'react'
import { trackEvent } from './analytics'

interface BIPEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BIPEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** נקרא פעם אחת בעליית האפליקציה (main.tsx) כדי לא לפספס את האירוע */
export function initInstallCapture() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BIPEvent
    emit()
  })
  addEventListener('appinstalled', () => {
    deferred = null
    trackEvent('install-done', 'התקנה: הושלמה')
    try { localStorage.setItem('vg-installed', '1') } catch { /* */ }
    emit()
  })
}

const ua = () => navigator.userAgent || ''
export const platform = {
  isIOS: () => /iphone|ipad|ipod/i.test(ua()) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  isAndroid: () => /android/i.test(ua()),
  isNative: () => !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
  isStandalone: () =>
    matchMedia('(display-mode: standalone)').matches ||
    matchMedia('(display-mode: window-controls-overlay)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true,
  isSafari: () => /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(ua()),
}

export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    const mq = matchMedia('(display-mode: standalone)')
    mq.addEventListener?.('change', l)
    return () => { listeners.delete(l); mq.removeEventListener?.('change', l) }
  }, [])

  const installed = platform.isStandalone() || platform.isNative()
  return {
    installed,
    canPrompt: !!deferred,
    isIOS: platform.isIOS(),
    isAndroid: platform.isAndroid(),
    async prompt(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
      if (!deferred) return 'unavailable'
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      trackEvent(outcome === 'accepted' ? 'install-accepted' : 'install-dismissed', outcome === 'accepted' ? 'התקנה: המשתמש אישר' : 'התקנה: המשתמש ביטל')
      deferred = null
      emit()
      return outcome
    },
  }
}
