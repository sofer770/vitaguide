import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'il.co.elhabriut.vitaguide',
  appName: 'VitaGuide',
  webDir: 'dist',
  backgroundColor: '#f4f8f7',
  android: { allowMixedContent: false },
  ios: { contentInset: 'automatic' },
}

export default config
