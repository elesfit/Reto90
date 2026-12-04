# Backend con Cloudflare Workers — ELESFIT 90

Estado de este documento: actualizado para reflejar el código de la rama `auth-access-control`. La existencia del código en GitHub no demuestra que esté desplegado ni conectado a servicios externos.

## Estado verificado del repositorio

En la rama `auth-access-control` existe una implementación de backend para Cloudflare Workers que incluye:

- Registro con Firebase Authentication Email/Password, reserva privada de username, perfil mínimo e inscripción inicial pendiente.
- Login por username y contraseña, verificación de email, comprobación del UID y del estado de cuenta, y emisión de Firebase custom token.
- Recuperación de contraseña con respuesta no enumerable.
- Autorización de acceso a la edición desde el servidor.
- Endpoints de consentimiento, progreso y leaderboard del ranking.
- Endpoints administrativos para listar y resolver inscripciones, suspender/activar cuentas, consultar auditoría y guardar revisiones del ranking.
- Límites de frecuencia por endpoint mediante seis bindings independientes.
- Reglas de Firestore con denegación por defecto, acceso propio limitado por allowlists de campos y controles de acceso de administrador.
- Pruebas unitarias, de navegador y del emulador de Firestore.

El workflow de GitHub Actions asociado al commit `b19b248389fb5b7fec2a62fcbb36669e75fdbf6d` finalizó correctamente. Incluyó pruebas del backend, pruebas de autenticación/almacenamiento local en navegador y pruebas de Firestore Security Rules en Firebase Emulator. Esto valida el código cubierto por esos tests, no la infraestructura externa ni el comportamiento en dispositivos reales.

## Estado de infraestructura y despliegue

No se ha verificado en esta revisión acceso operativo al panel de Cloudflare ni a Firebase Console. Por tanto, no se debe dar por hecho ninguno de estos puntos:

- Que el Worker de esta rama esté desplegado o que atienda `api.elesfit.com.ar`.
- Que exista el Worker aislado de staging o que esté asociado a `api-staging.elesfit.com.ar`.
- Que Firebase staging esté creado y configurado.
- Que las seis Rate Limiting bindings estén creadas y asociadas al Worker correcto.
- Que exista una cuenta de servicio con IAM mínimo y secretos correctamente cargados.
- Que las reglas de esta rama estén publicadas en Firebase.
- Que el frontend de staging esté publicado.

El estado del entorno debe comprobarse directamente en los paneles respectivos antes de ejecutar pruebas externas. No usar producción como sustituto de staging.

## Arquitectura prevista

- Frontend: GitHub Pages bajo el dominio ELESFIT.
- Backend HTTPS: Cloudflare Worker aislado por entorno.
- Identidad y contraseñas: Firebase Authentication Email/Password.
- Datos de negocio y progreso: Cloud Firestore.
- Almacenamiento de fotos: integración privada posterior, autorizada por el backend.
- No incorporar Cloudflare D1 ni Firebase Cloud Functions.

El Worker es la autoridad para operaciones privadas y administrativas. El cliente no puede elegir UID, colección ni ruta Firestore para operaciones privilegiadas. El progreso ordinario del participante usa Firebase SDK y queda sujeto a Security Rules.

## Flujos implementados en código

### Registro y autenticación

1. El registro valida y normaliza los datos.
2. Firebase Auth crea la identidad y envía la verificación de email.
3. El backend reserva el username y crea los documentos privados y el perfil mínimo.
4. Crea una inscripción con estado `pending`; no concede acceso a la edición.
5. Los cuatro documentos de Firestore se crean en un único commit atómico con precondición de inexistencia. Un conflicto confirmado no crea ninguno y permite compensar la identidad Auth. Ante un resultado ambiguo (por ejemplo, respuesta perdida), no eliminar la identidad que podría tener una inscripción pendiente válida: reconciliar en staging mediante lectura privilegiada de los documentos y del estado Auth. No se concede acceso automático.
6. El login resuelve username→UID y email privado en el backend, comprueba credenciales, UID, email verificado y estado activo. El email privado no se devuelve al navegador.
7. La recuperación mantiene una respuesta genérica para no revelar si existe una cuenta.

### Acceso a la edición

El acceso requiere identidad autenticada, email verificado, perfil activo, inscripción aprobada y edición habilitada. Las reglas distinguen lectura histórica de escritura: una edición finalizada puede permanecer legible, pero no admite nuevas escrituras ordinarias.

La interfaz no es una barrera de seguridad. Las operaciones protegidas vuelven a comprobar la autorización en el servidor y/o en Firestore Rules.

### Administración

Las rutas administrativas requieren token Firebase válido, email verificado, UID en `ADMIN_UID_ALLOWLIST`, custom claim `admin: true` y perfil activo. Las reglas de Firestore agregan el registro `adminAccess/{uid}.enabled` para las operaciones directas de administrador.

Las decisiones de aprobación/rechazo y cambios de estado de cuenta usan escrituras condicionadas por versión y auditoría. La asignación inicial de privilegios debe hacerse mediante un procedimiento seguro fuera de las rutas públicas. No habilitar una cuenta admin mediante datos enviados por el cliente.

### Ranking

El backend incluye consentimiento, progreso, leaderboard y revisión del entrenador. La elegibilidad y puntuación aplican las políticas definidas en el módulo de ranking. Sin embargo, los eventos de entrenamiento y pasos todavía dependen parcialmente de información declarada o registrada desde el cliente; no deben tratarse como prueba antifraude ni utilizarse para premios oficiales hasta incorporar validación suficiente y completar pruebas de extremo a extremo.

## Reglas de Firestore

El archivo `firestore.rules` de la rama permite únicamente los accesos definidos explícitamente y deniega el resto:

- `privateAccounts` y `usernames`: no accesibles desde el SDK cliente.
- `adminAccess`: privado; el cliente no puede leerlo ni habilitarse.
- `participants/{uid}`: lectura propia limitada a una lista cerrada de campos; escritura solo administrativa.
- `enrollments/{id}`: lectura propia limitada a estado y metadatos permitidos; escritura solo administrativa.
- `editions/{id}`: lectura pública solo cuando el documento contiene exclusivamente campos de catálogo permitidos; cambios solo administrativos.
- Progreso: acceso propio condicionado por cuenta activa, email verificado, inscripción aprobada y ventana de edición.
- Cualquier colección/ruta no autorizada expresamente queda denegada por la regla general.

Se agregaron pruebas fail-closed para perfiles e inscripciones: si se agrega un campo no permitido (por ejemplo, una nota privada o la identidad del revisor), la lectura del participante falla. Las pruebas de emulador han pasado en CI para el commit indicado arriba.

**Importante:** las reglas del repositorio no se publican automáticamente en Firebase por el mero hecho de pasar CI. No desplegarlas hasta completar la validación de staging y la revisión de cambios.

## Staging: configuración requerida

El procedimiento operativo está en `docs/runbook-staging-seguro.md`; la configuración del Worker está en `docs/configuracion-despliegue-worker.md`.

Staging debe utilizar:
- Proyecto Firebase independiente, por ejemplo `elesfit-90-staging`.
- Worker independiente y URL/subdominio exclusivo.
- Firestore vacío y cuentas ficticias.
- Seis Rate Limiting bindings con namespaces propios.
- Cuenta de servicio dedicada y permisos IAM mínimos.
- `ADMIN_UID_ALLOWLIST` vacío hasta completar el bootstrap administrativo seguro.
- Build `dist-staging/` generado con `scripts/build-staging.mjs`, sin editar la configuración Firebase productiva.

El build de staging valida las variables de Firebase y la URL del backend, rechaza valores de producción y separa el namespace de caché del service worker. No subir secretos ni el archivo de configuración generado al repositorio.

## Pruebas obligatorias antes de producción

- Registro duplicado y concurrencia de usernames.
- Verificación de email y login con email no verificado.
- Login incorrecto y recuperación no enumerables.
- Fallos parciales durante registro y reconciliación.
- Cuenta suspendida, inscripción pendiente/rechazada y acceso aprobado.
- Acceso a datos propios frente a datos de otro UID.
- Edición activa, futura y finalizada.
- Claim admin sin allowlist, allowlist sin claim y ausencia/deshabilitación de `adminAccess`.
- Pruebas de rate limit y fallo cerrado si falta un binding.
- Sesiones ya emitidas al suspender una cuenta.
- Pruebas E2E en Worker + Firebase staging.
- Pruebas de contador de pasos y ciclo de vida en un Android físico.
- Verificación de que fotos y datos privados no se filtran en caché, logs ni almacenamiento cliente.

## Restricciones de seguridad y operación

- No modificar ni desplegar en `main` o producción durante esta etapa.
- No publicar las reglas de Firestore de esta rama antes de staging.
- No habilitar facturación, planes pagos ni recursos con costo sin aprobación explícita.
- No pegar claves privadas, tokens, contraseñas ni JSON de cuenta de servicio en el chat o en GitHub.
- No retirar ni modificar el Apps Script público de fotos hasta tener una migración probada.
- No habilitar acceso offline a datos protegidos sin autorización vigente.
- No distribuir el APK debug a participantes: requiere pruebas en dispositivos físicos y un proceso de release separado.
