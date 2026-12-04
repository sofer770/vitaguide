import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AppProvider } from './store/AppContext'
import { initInstallCapture, platform } from './lib/install'
import { initAnalytics, trackEvent } from './lib/analytics'

initInstallCapture()
initAnalytics()

// פתיחה כאפליקציה מותקנת – נספר פעם אחת בכל פתיחה (סשן)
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
