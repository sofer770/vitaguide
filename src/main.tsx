import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AppProvider } from './store/AppContext'
import { initInstallCapture, platform } from './lib/install'
import { initAnalytics, trackEvent, trackVisit } from './lib/analytics'
import { markInstalled, trackOpen } from './lib/events'
import { getUser } from './lib/auth'

initInstallCapture()
initAnalytics()
trackVisit()
try { trackOpen(platform.isStandalone() || platform.isNative(), getUser()?.sub) } catch { /* */ }
addEventListener('appinstalled', () => markInstalled())

// פתיחה כאפליקציה מותקנת – נספר פעם אחת בכל פתיחה (סשן).
// התקנה חדשה – נספרת פעם אחת בכל מכשיר, בפתיחה הראשונה של האפליקציה המותקנת (עובד גם באייפון).
try {
  const kind = platform.isNative() ? 'android-apk' : platform.isStandalone() ? (platform.isIOS() ? 'pwa-ios' : platform.isAndroid() ? 'pwa-android' : 'pwa-desktop') : ''
  if (kind && !localStorage.getItem('vg-installed')) {
    localStorage.setItem('vg-installed', '1')
    trackEvent(`installed-${kind}`, `התקנה חדשה: ${kind}`)
  }
} catch { /* */ }
try {
  if (!sessionStorage.getItem('vg-launch')) {
    sessionStorage.setItem('vg-launch', '1')
    if (platform.isNative()) trackEvent('launch-android-apk', 'פתיחה: אפליקציית אנדרואיד (APK)')
    else if (platform.isStandalone()) trackEvent(platform.isIOS() ? 'launch-pwa-ios' : platform.isAndroid() ? 'launch-pwa-android' : 'launch-pwa-desktop',
      platform.isIOS() ? 'פתיחה: מותקנת באייפון/אייפד' : platform.isAndroid() ? 'פתיחה: מותקנת באנדרואיד (מהדפדפן)' : 'פתיחה: מותקנת במחשב')
  }
} catch { /* */ }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
