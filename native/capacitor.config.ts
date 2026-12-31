import type { CapacitorConfig } from '@capacitor/cli';

const staging = process.env.ELESFIT_ANDROID_STAGING === '1';
const webUrl = staging
  ? 'https://elesfit.com.ar/Reto90-staging/mapa/'
  : 'https://elesfit.com.ar/Reto90/mapa/';

const config: CapacitorConfig = {
  appId: staging ? 'com.elesfit.reto90.staging' : 'com.elesfit.reto90',
  appName: staging ? 'ELESFIT Beta' : 'ELESFIT',
  webDir: 'www',
  backgroundColor: '#000000',
  // La web lee este número para avisar cuando hay un instalador nuevo (mapa/ui/version-app.js).
  appendUserAgent: `ELESFIT-Android/${Number(process.env.ELESFIT_ANDROID_VERSION) || 1}`,
  server: { url: webUrl, cleartext: false, androidScheme: 'https' },
  plugins: { SplashScreen: { launchShowDuration: 0, backgroundColor: '#000000' } }
};

// App de prueba (ELESFIT_ANDROID_DEMO=1): trae el mapa adentro (www), sin URL remota ni login.
if (process.env.ELESFIT_ANDROID_DEMO === '1') {
  config.appId = 'com.elesfit.reto90.prueba';
  config.appName = 'ELESFIT Prueba';
  config.server = { androidScheme: 'https' };
}
export default config;
