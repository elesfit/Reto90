# ELESFIT multiplataforma — decisión Work 2 (2026-12-03)

Capacitor 7 ya es parte del repositorio Android. Mantener el mapa web como interfaz compartida, Firebase como identidad/persistencia y Cloudflare como API autorizada. No crear otro backend, otra base de datos ni otro motor EPS. El paquete iOS se prepara en la misma familia 7; no existe aún proyecto Xcode compilado ni distribución iOS.

## Contratos de plataforma

| Capacidad | Android | iOS | PWA |
|---|---|---|---|
| Pasos | StepCounter existente; Health Connect pendiente | Core Motion/HealthKit pendientes | Manual y estimación por movimiento en primer plano si hay permiso |
| Permiso | Plugin nativo | Permiso específico del futuro plugin | Solicitud por acción del usuario, sin asumir concesión |
| Notificaciones | Servicio de pasos existente; FCM pendiente | APNs/FCM pendiente | Web Push pendiente; detección de capacidad solamente |
| Almacenamiento | Persistencia web + datos del sensor segregados por UID/edición | Web; almacenamiento seguro nativo pendiente | Persistencia local no garantizada; servidor fuente de verdad |
| Pagos | Contrato de inscripción Work 1 | Contrato de inscripción Work 1 | Contrato de inscripción Work 1 |

`mapa/device-platform.js` centraliza detección de plataforma, permisos de movimiento, plugin registrado y capacidades. No declara Health Connect ni HealthKit operativos. No usar la detección de API como prueba de permiso o autenticidad. El adaptador de pasos expone `prepare`, `requestMotion`, `nativeCounter`, `source`; el plugin Android conserva `start`, `stop`, `getToday` y el namespace UID/edición. Los adaptadores de notificaciones, almacenamiento y pagos exponen por ahora únicamente disponibilidad; no crean registros ni envían comunicaciones o cobros.

## Persistencia y sincronización

Usar las mismas rutas autenticadas de progreso, identificadores de usuario y edición, y fechas del reto en todos los clientes. Separar dato medido, estimado y manual. No sumar fuentes ni duplicar pasos al cambiar dispositivo: conservar una fuente por día, reconciliar con el registro servidor y exigir corrección explícita; jamás convertir una estimación en medición validada. Antes de incorporar nuevas fuentes, acordar el versionado del contrato con EPS y probar concurrencia/reintentos. Los nombres `android-health-connect`, `ios-core-motion`, `ios-healthkit` son propuestas, no valores admitidos actuales. El Work 3 consume eventos/registros y decide puntuación; Work 2 no calcula premios.

## Ruta a iOS y Android de tienda

1. Mantener la APK de staging actual y su ID independiente. Para iOS QA iniciar en macOS con Xcode compatible, `ELESFIT_ANDROID_STAGING=1` (nombre histórico del selector compartido), `npm ci` si existe lock o `npm install`, `npx cap add ios`, `npm run sync:ios`, `npm run ios`. No ejecutar pasos de distribución o firma comercial. El proyecto nativo generado debe tener identificador `com.elesfit.reto90.staging`; verificarlo antes de instalar.
2. La configuración actual carga una URL HTTPS remota para pruebas; no tratarla como configuración final de tienda. Preparar un paquete local reproducible del frontend, revisar rutas/importaciones/assets, CSP y autenticación contra API HTTPS. Evaluar orígenes de WebView de forma explícita y coordinada: no abrir CORS indiscriminadamente ni relajar reglas de Firebase. Mantener staging y producción aislados. No sustituir el contenedor Android funcional hasta verificar el empaquetado.
3. Adaptador iOS: Core Motion para conteo compatible; HealthKit para pasos agregados siguiendo las fuentes y permisos del usuario. Declarar propósito de uso y capacidades nativas antes de solicitar permisos. Adaptador Android: comprobar disponibilidad/permiso de Health Connect y consultar agregados evitando doble conteo con StepCounter. No guardar muestras innecesarias ni datos de salud en logs, analytics o publicidad.
4. Notificaciones: consentimiento independiente, tokens asociados a UID/entorno, revocación en salida de sesión. Almacenamiento: separar cache no sensible de credenciales/datos privados; evaluar Keychain/Keystore, limpieza de sesión y revocación. No sustituir la autorización del servidor por almacenamiento local. Pagos: Work 1 define elegibilidad y políticas de compra por canal, sin activar cobros; revisar reglas vigentes de ambas tiendas antes de publicar. Configurar declaraciones de privacidad, eliminación de cuenta, consentimiento y política de datos de salud; no contratar membresías ni firmar releases sin autorización.

## PWA iPhone y verificación real

La PWA existente conserva manifest, iconos y shell de instalación. Verificar en Safari móvil HTTPS, instalación desde Compartir → Añadir a pantalla de inicio, apertura autónoma, login/logout, recuperación, aprobación, carga de entrenamientos y pasos manuales, persistencia al cerrar/reabrir y sincronización con el mismo usuario QA Android. El sensor web no garantiza seguimiento con pantalla bloqueada. Web Push de iOS requiere una web app instalada y consentimiento; no implementado. Inspeccionar también navegación offline sin mostrar datos privados de otra sesión.

Matriz mínima: Chrome/Android, Safari/iPhone con y sin instalación, Android QA físico, iOS simulador (UI), iOS físico (sensores). Probar permiso denegado/revocado, sensor inexistente, cambio de cuenta, reinstalación, dos dispositivos concurrentes, error de red y reintento. Las pruebas Node cubren capacidades simuladas; no reemplazan esta matriz real.

Referencias: [Capacitor 7 iOS](https://capacitorjs.com/docs/v7/ios), [configuración](https://capacitorjs.com/docs/v7/config), [Core Motion](https://developer.apple.com/documentation/coremotion/cmpedometer), [HealthKit](https://developer.apple.com/documentation/healthkit), [Health Connect](https://developer.android.com/health-and-fitness/health-connect/aggregate-data), [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), [Google Play Health](https://support.google.com/googleplay/android-developer/answer/14738291).
