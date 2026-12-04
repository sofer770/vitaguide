import type { CapacitorConfig } from '@capacitor/cli'

// כשמוגדר CAP_SERVER_URL (בבנייה ב-GitHub), אפליקציית האנדרואיד/iOS טוענת את האתר המפורסם
// ושומרת אותו במכשיר (Service Worker). כך כל עדכון תוכן מגיע למשתמשים אוטומטית,
// בלי להוריד ולהתקין APK חדש. בלי המשתנה – התוכן נארז בתוך האפליקציה (מצב מקומי).
const serverUrl = process.env.CAP_SERVER_URL

const config: CapacitorConfig = {
  appId: 'il.co.elhabriut.vitaguide',
  appName: 'VitaGuide',
  webDir: 'dist',
  backgroundColor: '#f4f8f7',
  server: serverUrl
    ? { url: serverUrl, errorPath: 'offline.html', allowNavigation: [new URL(serverUrl).host] }
    : undefined,
  android: { allowMixedContent: false },
  ios: { contentInset: 'automatic' },
}

export default config
