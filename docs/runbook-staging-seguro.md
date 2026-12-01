# ELESFIT 90 — runbook de staging seguro

Estado: guía operativa. No crea recursos, no cambia secretos, no despliega y no modifica producción.

## Objetivo y aislamiento

Staging debe ser un entorno independiente. No reutilizar colecciones, credenciales, cuentas de servicio, claves de Firebase, rate limit namespaces ni almacenamiento de producción.

Antes de ejecutar pruebas:
- Crear/seleccionar un proyecto Firebase separado para staging (por ejemplo, elesfit-90-staging).
- Crear un Worker separado para staging y una ruta/subdominio exclusivo, sin reemplazar api.elesfit.com.ar.
- Usar una base Firestore vacía y reglas restrictivas; no copiar participantes, fotos, emails ni documentos reales.
- Usar cuentas ficticias y direcciones de email controladas por el titular.
- Mantener deshabilitada cualquier integración automática que publique la rama en Pages o en el Worker de producción.
- No habilitar planes pagos ni activar facturación para completar esta etapa.

Si no se puede garantizar el aislamiento anterior, detenerse: no convertir producción en staging.

## 1. Preparar Cloudflare Worker de staging

### Paquetes locales reproducibles (no despliegue)

Con las variables públicas de Firebase staging y el manifiesto de seis namespaces, `node scripts/build-worker-staging.mjs` genera un directorio nuevo `.worker-staging-build-*` ignorado por Git. Incluye módulos, reglas, `firebase.json`, `wrangler.json` para el Worker independiente `elesfit-90-api-staging` con seis bindings, sin rutas/DNS ni `workers.dev`, y `STAGING-ONLY.json` (proyecto, host y escenario). No incluye secretos ni activa pagos, fotos o respaldo. El Worker generado rechaza cualquier host que no sea `api-staging.elesfit.com.ar`, proyecto/API key distintos o entorno diferente de staging. No aplicar reglas al proyecto productivo. Revisar el paquete y las consolas; el manifiesto local no prueba que los namespaces estén aislados en la cuenta real. El archivo `wrangler.json` usa la [configuración oficial de rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). La ruta personalizada debe verificarse y configurarse solo en el Worker staging autorizado.

### Simulación de una edición activa antes de febrero

La hora real de servidor seguirá gobernando el acceso. Opcionalmente configurar **ambas** `ELESFIT_STAGING_TEST_START_1` y `ELESFIT_STAGING_TEST_START_2` (YYYY-MM-DD, lunes separados al menos 90 días), junto con `ELESFIT_ENVIRONMENT=staging`. Por ejemplo para una prueba el 1/12/2026: 2026-11-30 y 2027-03-01. Con exactamente las mismas variables generar Worker y web (`node scripts/build-staging.mjs`), revisar `STAGING-ONLY.json`, configurar el documento `editions/ELESFIT_90` de staging con inicio primera cohorte 03:00 UTC y final exclusivo segunda cohorte más 90 días 03:00 UTC. El generador cambia únicamente las copias de política, reglas, etiquetas de mapa y admin; deja el repositorio, landing comercial y calendario productivo intactos. Cada escenario debe usar datos ficticios aislados y no mezclarse con otro calendario en la misma base sin revisión y recuperación. Sin las dos variables conserva febrero/mayo. No introducir un reloj falso del dispositivo. No desplegar estas copias en producción, ni usar el APK de prueba para tocar datos reales.

En Cloudflare Dashboard:
1. Abrir Workers & Pages y crear un Worker nuevo con nombre claramente identificable como staging.
2. No editar ni reemplazar el Worker que atiende api.elesfit.com.ar.
3. Asignar al Worker de staging una URL de prueba o subdominio independiente.
4. En Settings → Bindings, crear seis Rate Limiting bindings, cada uno con namespace ID propio y no compartido:
   - REGISTER_LIMITER: 10 solicitudes / 60 s.
   - LOGIN_LIMITER: 8 solicitudes / 60 s.
   - RECOVERY_LIMITER: 4 solicitudes / 60 s.
   - EDITION_LIMITER: 60 solicitudes / 60 s.
   - RANKING_LIMITER: 60 solicitudes / 60 s.
   - ADMIN_LIMITER: 30 solicitudes / 60 s.
5. Registrar los namespace IDs en el registro interno de staging, nunca en Git ni en el frontend.
6. Verificar que los seis bindings estén asociados al Worker de staging y que ninguno apunte a un namespace de producción.

Los límites son valores iniciales de prueba, no garantías globales ni controles antifraude. La API debe responder 503 y no continuar si falta un binding o falla el servicio de rate limiting.

## 2. Preparar Firebase de staging

En Firebase Console:
1. Seleccionar el proyecto aislado de staging.
2. Habilitar Authentication con Email/Password.
3. Agregar el origen canónico https://elesfit.com.ar a Authentication → Settings → Authorized domains en el proyecto staging (la app de pruebas se publica bajo /Reto90-staging/ en ese mismo origen). No es necesario habilitar un host adicional para la app.
4. Crear Firestore en modo seguro; no importar datos reales.
5. Mantener reglas deny-by-default hasta ejecutar y aprobar las pruebas de reglas.
6. Registrar la Web API Key del proyecto para configurar el Worker y el cliente de staging. Es una configuración pública, pero no debe confundirse con una clave de producción.
7. El archivo fuente mapa/firebase-config.js permanece fijado al proyecto de producción. Para staging, usar exclusivamente el generador scripts/build-staging.mjs: genera dist-staging/mapa/firebase-config.js a partir de variables de entorno, sin modificar el archivo fuente. No editar manualmente ni reemplazar el archivo productivo.
8. Publicar el contenido de dist-staging bajo una ruta independiente del mismo origen permitido por CORS: https://elesfit.com.ar/Reto90-staging/ (la app quedará en /Reto90-staging/mapa/). El Worker staging debe usar el host api-staging.elesfit.com.ar. No servir el frontend desde otro origen mientras CORS esté limitado a https://elesfit.com.ar.
9. Antes de probar, verificar en el archivo generado y en la pestaña Network del navegador que projectId/authDomain sean del proyecto staging y las solicitudes vayan a api-staging.elesfit.com.ar. Si aparece elesfit-90 como projectId o api.elesfit.com.ar como API, detener las pruebas.

Cuenta de servicio:
- Crear una cuenta dedicada a staging, no reutilizar una cuenta de producción.
- Conceder solo los permisos mínimos necesarios para las operaciones Firestore y la consulta de usuarios de Firebase Auth (firebaseauth.users.get).
- Revisar IAM antes de generar una clave privada. Preferir credenciales sin clave estática cuando la arquitectura lo permita.
- Si se requiere JSON de cuenta de servicio, cargarlo directamente como Worker Secret desde el panel seguro. No pegarlo en ChatGPT, tickets, GitHub, Pages, archivos del repositorio ni logs.
- No asignar privilegios Owner o Editor de proyecto como atajo.

## 2.1 Generar el frontend de staging sin tocar producción

En un checkout limpio de la rama de trabajo, preparar estas variables de entorno únicamente en el entorno local/CI de staging:
- ELESFIT_STAGING_FIREBASE_API_KEY
- ELESFIT_STAGING_FIREBASE_AUTH_DOMAIN
- ELESFIT_STAGING_FIREBASE_PROJECT_ID
- ELESFIT_STAGING_FIREBASE_STORAGE_BUCKET
- ELESFIT_STAGING_FIREBASE_MESSAGING_SENDER_ID
- ELESFIT_STAGING_FIREBASE_APP_ID
- ELESFIT_STAGING_API_BASE_URL=https://api-staging.elesfit.com.ar

Ejecutar:

```sh
node scripts/build-staging.mjs
```

El comando exige todas las variables, rechaza el projectId y la API key de producción, valida authDomain/storageBucket/appId del proyecto y rechaza el API productivo; luego crea dist-staging/ con copias de mapa/ y assets/ y una firebase-config.js generada para staging. También cambia el nombre/prefijo de caché del service worker a reto90-staging-* para que al activar staging no borre las cachés de producción. El almacenamiento local se particiona por projectId Firebase + UID + edición. Si falta una variable o no coincide el entorno, el build se detiene sin recurrir a producción. No subir las variables ni el archivo generado al repositorio. Publicar el contenido de dist-staging bajo /Reto90-staging/ en el origen canónico, manteniendo intacta la ruta /Reto90/.

El generador solo acepta `dist-staging/` en el checkout, rechaza symlinks y carpetas preexistentes sin su marcador de generación. Construye primero en una carpeta temporal y conserva la versión generada anterior en `.dist-staging-previous-*` (ignorada por Git). Si hay un build antiguo sin marcador, moverlo manualmente antes de continuar; no borrar directorios desconocidos.

## 3. Configurar variables y secretos del Worker de staging

Configurar únicamente en el Worker de staging:
- ELESFIT_ENVIRONMENT=staging: obligatorio para que el Worker exija un proyecto no productivo.
- FIREBASE_PROJECT_ID: ID exacto del proyecto Firebase staging (debe coincidir con project_id de la cuenta de servicio).
- FIREBASE_WEB_API_KEY: Web API Key del Firebase staging.
- FIREBASE_SERVICE_ACCOUNT_JSON: secreto de la cuenta de servicio staging, si el método aprobado requiere JSON.
- ADMIN_UID_ALLOWLIST: mantener vacío hasta completar la verificación del administrador y el bootstrap privilegiado.

No copiar valores de producción. No incluir valores reales en este documento ni en Git. El backend usa FIREBASE_PROJECT_ID para construir las rutas Firestore y consultar los custom claims en el proyecto correcto; si falta, conserva el valor de producción solo para el Worker productivo.

### Comprobación local previa (sin llamadas externas)

En un entorno local seguro que ya tenga las variables del frontend y Worker, ejecutar `node scripts/check-staging-config.mjs`. Completar el manifiesto local `ELESFIT_STAGING_RATE_LIMIT_NAMESPACES` con un objeto JSON de las seis variables de bindings y sus namespace IDs distintos (strings numéricos); no guardarlo en Git. Si se va a probar R2, indicar `ELESFIT_STAGING_PRIVATE_PHOTOS_BUCKET` con el nombre claramente aislado de staging. El comando solo imprime identificadores de comprobación, booleanos y `remoteValidated:false`: verifica coherencia de proyecto y API key, metadata de cuenta dedicada, separación de namespaces, forma de allowlist y flags. No genera recursos ni secretos, no prueba llamadas reales, no demuestra aislamiento de recursos ya configurados ni verifica IAM, DNS, dominio público del bucket o permisos reales. Confirmar estos elementos en consolas antes de continuar. No extraer secretos de Cloudflare ni pegarlos en el chat solo para pasar esta comprobación.

## 4. Bootstrap administrativo controlado

No asignar admin: true ni completar ADMIN_UID_ALLOWLIST hasta:
1. Crear una cuenta ficticia/operativa de staging bajo control del titular.
2. Verificar su email.
3. Confirmar su UID desde Firebase Console por un canal seguro.
4. Asignar el custom claim mediante un procedimiento privilegiado y auditado (Admin SDK o proceso administrativo seguro).
5. Crear `adminAccess/{uid}` con `enabled: true` mediante una escritura privilegiada del proyecto staging; Firestore Rules exige ese registro además del claim, email verificado y perfil activo.
6. Añadir exactamente ese UID a la allowlist del Worker staging.
7. Probar por separado los casos negativos: claim sin allowlist, allowlist sin claim y claim sin documento `adminAccess` deben ser denegados.

No compartir UID privado, tokens, claves o credenciales por chat. El administrador inicial de producción es una operación separada y no forma parte de este runbook.

## 5. Matriz de pruebas obligatorias

Usar cuentas ficticias y documentar resultado, fecha, entorno y evidencia sin PII.

### Registro y autenticación
- Registro válido crea inscripción pendiente.
- Email de verificación enviado; email no verificado no autoriza edición.
- Username duplicado se rechaza sin revelar información sensible.
- Login correcto devuelve sesión válida.
- Contraseña incorrecta, usuario inexistente y recuperación mantienen respuestas no enumerables.
- Rate limit devuelve 429 al superar el umbral.
- Binding ausente o indisponible devuelve 503 (fail closed).

### Autorización de edición
- Inscripción pendiente: denegada.
- Inscripción rechazada: denegada.
- Cuenta suspendida: denegada.
- Cuenta activa + inscripción aprobada + email verificado + edición habilitada: autorizada.
- Grupo distinto de ene27 o abr27: denegado.
- Grupo manipulado desde navegador o query string: ignorado; prevalece el valor asignado por servidor.
- Edición finalizada: solo lectura, sin mutaciones.

### Administración
- Usuario común no puede listar ni modificar inscripciones.
- Claim admin sin allowlist: denegado.
- Allowlist sin claim: denegado.
- Email admin sin verificar: denegado.
- Aprobar una inscripción pendiente asigna solo ene27 o abr27.
- Rechazar una inscripción pendiente registra el motivo permitido.
- Repetir aprobación/rechazo o operar sobre estado obsoleto devuelve conflicto sin sobrescribir.
- Suspender bloquea acceso; reactivar restaura acceso solo si la inscripción sigue aprobada.
- Auditoría registra actor, acción, usuario objetivo, transición y timestamp sin emails, tokens ni secretos.
- Un fallo en el commit no debe dejar una mutación sin su evento de auditoría.

### Ranking
- Cuenta no autorizada o sin consentimiento no accede al leaderboard.
- Cada cuenta ve exclusivamente la cohorte asignada por el servidor.
- Cambiar groupId en cliente no cambia el resultado.
- Verificar límites, paginación y datos públicos mínimos.
- Mantener ranking como no oficial; no usarlo para premios hasta completar controles antifraude y revisión del entrenador.

### Datos locales y privacidad
- `BASELINE_SYNC_ENABLED=true` únicamente en Worker con `ELESFIT_ENVIRONMENT=staging`, después de configurar los servicios aislados. Sin ese flag, el formulario conserva modo local. Nunca usar datos reales de salud/fotos en pruebas. El documento existente en la jerarquía `editions/ELESFIT_90/participants/{uid}/progress/initial-control-v1` se escribe solo por el Worker, con autorización de prelanzamiento, consentimiento y precondición de versión. Permitir lectura posterior por cuenta autorizada, no modificar el control remoto una vez iniciada la competición. El panel admin consulta por username y registra acceso sin valores sensibles; probar negaciones y conflictos. El flag no habilita fotos.
- Prototipo de fotos del control inicial: habilitar adicionalmente `BASELINE_PHOTOS_ENABLED=true` y el binding R2 privado `PRIVATE_PHOTOS` solo tras autorización del titular para provisionar storage de staging (sin dominio público ni r2.dev). Consultar [API R2 Worker](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/). Solo JPEG, máximo 2 MiB y dimensiones acotadas, claves internas opacas por namespace y tres poses. Se requiere control inicial previamente guardado y consentimiento por imagen; una foto reemplaza la misma pose. Pruebas sintéticas de autorización, ausencia de binding/flag, cohortes, tamaño, descargas, retiro, auditoría y caché. Falta validar el bucket real, una validación más completa de imagen, políticas de retención, borrado de cuentas y recuperación antes de producción. No usar fotografías reales en staging.
- El Worker valida segmentos de JPEG y escaneo estructural, elimina metadatos de aplicación y comentarios (incluidos EXIF/GPS/XMP) antes de guardar, pero no realiza decodificación completa de imagen. Una cuenta autorizada en prelanzamiento puede cargar; durante reto o historial solo leer/retirar su copia remota, revalidando identidad/cohorte/namespace antes de borrar. El mapa de staging añade «Privacidad de fotos iniciales» en Más, con confirmación y conservación de la copia local. Revisar acceso tras suspensión, eliminación de cuenta y retención en staging real. No se crea ni habilita un bucket con este cambio.
- Respaldo semanal: habilitar `WEEKLY_SYNC_ENABLED=true` solo en el Worker aislado. Desde dos sesiones autorizadas en dispositivos de prueba, navegar a Más → Respaldo semanal en cuenta. Comprobar subida, recuperación tras confirmación, identidad/cohorte, revisión atómica, conflicto simultáneo, suspensión, fechas futuras, desconexión y conservación de controles locales. Usar una edición de pruebas con fechas controladas sin modificar el calendario comercial productivo ni el reloj del dispositivo; el calendario fijo de cohorte impide escribir antes del inicio, por lo que la prueba anticipada debe realizarse con fixtures/emulador o un despliegue de staging de calendario explícitamente aislado y revisado. No alterar las fechas de producción para probar. Revisión adicional de carreras de autorización/commit y política de retención antes de activar fuera de staging.
- Antes de producción: aprobar términos y política de privacidad, confirmar responsable, contacto, consentimiento, plazos de retención, borrado/rectificación y eliminación de cuenta, revisar datos sensibles, seguridad de copias y proveedor privado de fotos. `mapa/legal.html` es un borrador visible solo de desarrollo, no una política final.
- Dos cuentas en el mismo dispositivo no comparten perfil ni progreso local.
- Logout desmonta el mapa, cancela listeners y limpia estado sensible de memoria.
- Cambiar de cuenta no recupera datos de la cuenta anterior.
- Sin conexión y sin autorización revalidada, el mapa privado no se abre como fallback del almacenamiento legado.
- La cola de fotos no debe enviarse a Apps Script público ni aceptar una clave compartida expuesta en JavaScript.
- Las fotografías locales aceptan JPEG, PNG o WebP; el archivo original está limitado a 20 MiB, la imagen decodificada a 40 megapíxeles y el resultado JPEG comprimido a 8 MiB. Al desmontar el mapa se revocan las URLs temporales y se cierra la conexión IndexedDB. Estos límites protegen el procesamiento local, no sustituyen validación del lado servidor.
- El almacenamiento actual sigue siendo IndexedDB local particionado por proyecto Firebase + UID + edición; no está cifrado por la aplicación ni sincronizado con el entrenador. El envío manual por el participante es explícito. No declarar las fotos como recibidas ni disponibles para el entrenador por el mero hecho de guardarlas localmente.
- Antes de habilitar R2, implementar rutas autenticadas que obtengan UID desde Firebase ID token y edición desde configuración del servidor; validar inscripción/cuenta activa y permiso de escritura; limitar bytes y MIME real por firma; generar object keys no predecibles del lado servidor; asociar metadata de UID/edición/fecha; restringir lectura al propio participante y al administrador autorizado; registrar auditoría, cuotas y política de borrado. No exponer URLs públicas ni aceptar bucket/key suministrados por el navegador.


### Android físico
El APK generado por el workflow de esta rama debe apuntar a staging, no a producción. `native/capacitor.config.ts` selecciona la ruta aislada cuando `ELESFIT_ANDROID_STAGING=1`; el workflow Android de esta rama ya establece esa variable.

Para preparar un APK de staging manualmente desde `native/`:

```sh
ELESFIT_ANDROID_STAGING=1 bash scripts/prepare-android.sh
cd android
./gradlew assembleDebug
```

No omitir la variable al preparar un APK para pruebas. Sin ella, Capacitor conserva la URL de producción. Publicar primero `dist-staging/` bajo `/Reto90-staging/` y comprobar en el APK instalado que carga esa ruta y llama a `api-staging.elesfit.com.ar`.

- Instalar APK de staging/debug en dispositivo de prueba.
- Verificar permiso de actividad física y notificaciones.
- Contar con pantalla encendida, apagada y app minimizada.
- Verificar cambio de día, reinicio del teléfono, cierre del proceso y falta de sensor.
- Logout y cambio de cuenta no deben mezclar namespaces.
- Registrar modelo Android, versión del sistema y resultado; no asumir compatibilidad universal por el build CI.

## 6. Evidencia y criterio de salida

Guardar una planilla de pruebas con columnas: ID, escenario, cuenta ficticia, entorno, resultado esperado, resultado observado, evidencia sanitizada, fecha y responsable.

Criterios mínimos:
- Todas las pruebas críticas pasan.
- Cero exposición de datos reales o secretos.
- Cero acceso al mapa ante autorización fallida.
- Cero operaciones admin sin claim + allowlist + email verificado.
- Auditoría atómica y concurrencia comprobadas.
- Reglas Firestore revisadas y probadas en Emulator Suite.
- Fotos migradas a almacenamiento autenticado.
- Aislamiento offline probado.
- Android probado en dispositivos físicos.

Un fallo crítico bloquea el avance; no se compensa con pruebas unitarias verdes.

## 7. Publicación

Staging aprobado no implica autorización de producción. Antes de cualquier publicación:
1. Revisar el diff completo de la rama y los permisos/secretos del entorno objetivo.
2. Confirmar que el workflow de deploy apunta al entorno correcto.
3. Preparar rollback probado.
4. Obtener autorización expresa del titular.
5. Desplegar primero el Worker y luego el frontend según el orden validado.
6. Verificar health, login, autorización, panel y logs sin PII.
7. No fusionar el PR ni tocar main como parte de este runbook.

## Estado al redactar

- La rama auth-access-control contiene las rutas y el panel administrativo, pero no están desplegados.
- Los seis bindings, secretos, cuenta de servicio, claim y allowlist no están configurados.
- No se ha creado ni validado un entorno staging.
- Este archivo es documentación solamente; no realiza ninguna acción en Cloudflare, Firebase ni producción.
