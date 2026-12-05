import type { CapacitorConfig } from '@capacitor/cli';

// Palladianist – guscio nativo iOS. Il contenuto è la build statica di Astro (cartella dist),
// incluso nell'app: lettura e audio funzionano anche offline.
const config: CapacitorConfig = {
  appId: 'org.palladianist.read',
  appName: 'Palladianist',
  webDir: 'dist',
  backgroundColor: '#F6F1E7',
  ios: {
    contentInset: 'never',
    limitsNavigationsToAppBoundDomains: false
  }
};

export default config;
