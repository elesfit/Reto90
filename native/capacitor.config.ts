import type { CapacitorConfig } from '@capacitor/cli';

const staging = process.env.ELESFIT_ANDROID_STAGING === '1';
// App de prueba: trae el mapa adentro (www) y no carga ninguna URL remota ni pide login.
const demo = process.env.ELESFIT_ANDROID_DEMO === '1';
const webUrl = staging
  ? 'https://elesfit.com.ar/Reto90-staging/mapa/'
  : 'https://elesfit.com.ar/Reto90/mapa/';

const config: CapacitorConfig = {
  appId: demo ? 'com.elesfit.reto90.prueba' : staging ? 'com.elesfit.reto90.staging' : 'com.elesfit.reto90',
  appName: demo ? 'ELESFIT Prueba' : staging ? 'ELESFIT QA' : 'ELESFIT',
  webDir: 'www',
  server: demo ? { androidScheme: 'https' } : { url: webUrl, cleartext: false, androidScheme: 'https' },
  plugins: { SplashScreen: { launchShowDuration: 0 } }
};

// App de prueba (ELESFIT_ANDROID_DEMO=1): trae el mapa adentro (www), sin URL remota ni login.
if (process.env.ELESFIT_ANDROID_DEMO === '1') {
  config.appId = 'com.elesfit.reto90.prueba';
  config.appName = 'ELESFIT Prueba';
  config.server = { androidScheme: 'https' };
}
export default config;
