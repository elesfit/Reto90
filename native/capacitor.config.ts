import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.elesfit.reto90',
  appName: 'ELESFIT 90',
  webDir: 'www',
  server: { url: 'https://elesfit.com.ar/Reto90/mapa/', cleartext: false, androidScheme: 'https' },
  plugins: { SplashScreen: { launchShowDuration: 0 } }
};
export default config;
