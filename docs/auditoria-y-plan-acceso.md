# ELESFIT 90 — auditoría y plan de migración de acceso

Fecha de auditoría: 2026-11-29  
Rama de trabajo: `auth-access-control`  
Alcance: revisión estática del frontend publicado en el repositorio. Esta auditoría no modifica el mapa ni el servicio publicado.

## 1. Estado actual observado

- El mapa vive en `mapa/index.html` y se sirve como frontend estático desde GitHub Pages.
- La bienvenida solicita un nombre y permite elegir un grupo. No hay autenticación de cuenta.
- El estado principal del participante se guarda en `localStorage` bajo la clave `elesfit-mapa-v1`.
- Las fotos se guardan localmente en IndexedDB (`elesfit-fotos`) y se encolan para su envío si el participante acepta compartirlas.
- El identificador local se genera en el navegador. No acredita identidad ni inscripción.
- El envío de fotos se realiza desde el navegador a un endpoint de Google Apps Script y el frontend incluye una clave compartida. Cualquier secreto que se incluya en HTML/JavaScript público debe considerarse expuesto.
- El service worker cachea el shell del mapa y aplica caché a solicitudes GET. No existe una barrera de autenticación antes de cargar el mapa.
- El respaldo actual serializa el estado de la aplicación, lo comprime y lo coloca en el fragmento de una URL. No es un mecanismo de autenticación ni de autorización; puede revelar información si el enlace se comparte.
- El repositorio contiene el frontend y los recursos estáticos, pero no contiene el código fuente del Apps Script. Por eso no se puede certificar desde este repositorio la validación, permisos y configuración de acceso de Drive.

## 2. Riesgos que deben corregirse

1. **Acceso sin identidad:** cualquier visitante puede abrir el mapa y crear un estado local.
2. **Identidad falsificable:** el ID generado por JavaScript puede copiarse o modificarse y no debe usarse como prueba de identidad.
3. **Autorización solo en interfaz:** ocultar botones no protege datos. El backend y las reglas de base de datos deben validar cada operación.
4. **Clave compartida en cliente:** la clave del endpoint de fotos está dentro del código público y puede reutilizarse. Debe dejar de aceptarse como credencial.
5. **Datos no sincronizados:** progreso, medidas y cargas están vinculados al almacenamiento del navegador. Cambiar de dispositivo o borrar datos puede hacerlos perder.
6. **Fotos desacopladas del estado:** los blobs viven en IndexedDB y no forman parte del respaldo JSON del progreso.
7. **Caché/offline:** el service worker debe revisarse para evitar que datos privados o pantallas autenticadas queden disponibles después de cerrar sesión o revocar una inscripción.
8. **Respaldo por URL:** los enlaces de respaldo no deben ser tratados como privados ni como credenciales de acceso.

## 3. Reglas de negocio confirmadas

### Cuenta permanente
- Cada participante tiene una cuenta reutilizable en todas las ediciones.
- El nombre de usuario es el identificador de inicio de sesión.
- El email es obligatorio para recuperación de contraseña.
- Las contraseñas nunca se guardan en Firestore ni en el frontend en texto plano.

### Inscripción por edición
- Crear una cuenta no habilita el mapa.
- Cada edición exige una inscripción y un pago independientes.
- El pago se confirma manualmente por administración.
- Sin inscripción aprobada, el participante solo puede acceder a registro/login, listado de ediciones y estado de su inscripción. No puede descargar ni usar el mapa, ni siquiera offline.
- Una edición anterior conserva su historial; una edición nueva permanece bloqueada hasta su aprobación.

### Estados independientes
- Cuenta: activa / suspendida.
- Inscripción: pendiente / aprobada / rechazada.
- Edición: próxima / activa / finalizada.

### Administración
El panel administrativo deberá permitir crear y editar cuentas, restablecer accesos, activar/suspender cuentas, crear ediciones, inscribir participantes, aprobar/rechazar pagos, consultar progreso y fotos según permisos, y revocar accesos.

## 4. Arquitectura objetivo propuesta

- **Frontend:** GitHub Pages conserva la landing y el mapa, pero el mapa pasa a cargarse solo después de validar sesión e inscripción.
- **Identidad:** Firebase Authentication. Como el login solicitado usa username y no email, se necesita un backend seguro para resolver el username y validar credenciales, y emitir una sesión/token. No se debe hacer esa conversión en JavaScript público ni exponer emails internos.
- **Base de datos:** Firestore con datos separados por `participantId` y `editionId`.
- **Autorización:** reglas de Firestore y backend validan UID, estado de cuenta, inscripción aprobada y edición. Los permisos administrativos se asignan solo desde backend.
- **Fotos:** Cloud Function/backend valida token, inscripción, tipo real de archivo, tamaño y cuota. Después guarda en Drive con permisos controlados. El frontend no contiene claves compartidas ni credenciales de Drive.
- **Offline:** solo para una sesión previamente autenticada y una edición aprobada. No cachear información privada compartida en el shell público; al cerrar sesión o revocar acceso, limpiar datos locales protegidos y evitar revalidaciones offline indefinidas.
- **Costos:** no activar Blaze, facturación ni servicios pagos hasta revisar el diseño final, cuotas y alertas de presupuesto. Cloud Functions requiere un proyecto con facturación habilitada; no asumir que será costo cero.

## 5. Modelo de datos inicial

- `users/{uid}`: username normalizado, email de recuperación (con acceso restringido), estado de cuenta, fecha de alta.
- `editions/{editionId}`: nombre, fechas, estado, configuración de la edición.
- `enrollments/{enrollmentId}`: uid, editionId, estado de pago/inscripción, fecha y referencia administrativa.
- `participants/{uid}/editions/{editionId}`: perfil operativo y preferencias específicas de esa edición.
- `participants/{uid}/editions/{editionId}/weeks/{weekId}`: hábitos, rutinas y registros semanales.
- `participants/{uid}/editions/{editionId}/controls/{controlId}`: medidas, pruebas y referencias de fotos.
- Las fotos se guardan en Drive/backend con IDs no predecibles y metadatos mínimos; no usar el nombre del participante como control de acceso.

Los nombres son una propuesta lógica, no colecciones desplegadas.

## 6. Migración segura por etapas

### Etapa A — preparación (sin tocar producción)
- Congelar el comportamiento actual como referencia.
- Mantener una copia de respaldo del frontend y del estado actual de la rama principal.
- Obtener y revisar el código fuente del Apps Script y sus permisos reales de Drive.
- Definir proyecto Firebase, dominios autorizados, administradores y límites de gasto antes de habilitar servicios.

### Etapa B — backend y reglas
- Crear autenticación, resolución segura de username y recuperación por email.
- Crear modelo de ediciones/inscripciones y reglas de acceso.
- Implementar endpoints protegidos para fotos y administración.
- Probar con cuentas ficticias y datos de prueba, sin datos reales de participantes.

### Etapa C — frontend de acceso
- Crear pantallas de registro, login, recuperación, listado de ediciones y estado de pago.
- Mantener el mapa inaccesible hasta que el backend confirme autorización.
- Migrar el mapa para leer/escribir por UID y edición.
- Mantener compatibilidad de importación solo mediante una herramienta de migración controlada.

### Etapa D — preservación y pruebas
- Diseñar importación de progreso existente, cargas, medidas, controles y referencias de fotos.
- No asumir que los respaldos actuales incluyen los blobs de IndexedDB.
- Verificar integridad, duplicados, correspondencia de participante y edición.
- Probar suspensión, pago pendiente/rechazado, aprobación, vencimiento, revocación, cambio de dispositivo y modo offline.

### Etapa E — publicación
- Publicar primero en entorno de prueba.
- Validar con el administrador y un participante de prueba.
- Recién con aprobación explícita, preparar el merge a `main` y la publicación.
- Mantener un procedimiento de rollback probado.

## 7. Criterios de aceptación

- Una cuenta activa sin inscripción aprobada no puede abrir ni consultar datos del mapa.
- Una inscripción aprobada habilita solo la edición correspondiente.
- Una cuenta suspendida pierde acceso aunque tenga inscripciones anteriores.
- Los datos de distintas ediciones no se mezclan.
- Las reglas de servidor impiden leer/escribir datos ajenos aunque se manipule el JavaScript.
- Las fotos no pueden subirse usando una clave pública estática.
- La revocación y el cierre de sesión invalidan la sesión y limpian datos protegidos del dispositivo según la política acordada.
- Se conserva una vía verificada de migración y recuperación de los datos históricos.

## 8. Bloqueos antes de implementar y desplegar

1. Código fuente del Apps Script actual y configuración real de permisos de Drive.
2. Proyecto Firebase elegido y confirmación explícita antes de habilitar servicios o facturación.
3. Definir quién será administrador y cómo se protege su cuenta.
4. Definir la política de conservación/eliminación de fotos y datos al finalizar cada edición.
5. Diseñar y probar la importación de los datos locales existentes antes de cambiar el acceso de participantes reales.

**Estado:** auditoría inicial documentada. No se modificó `mapa/index.html`, `mapa/sw.js`, el Apps Script ni la rama `main`.


## Auditoría complementaria del Apps Script de fotografías

Código revisado: receptor HTTP de Google Apps Script compartido por el propietario. La revisión cubre el código fuente recibido; no certifica la configuración de despliegue, la propiedad real de las carpetas ni los permisos de Google Drive.

### Flujo actual
- `doPost` analiza JSON y compara `d.k` con una clave estática.
- Crea o reutiliza carpetas bajo la raíz de Drive: reto, grupo y persona.
- Construye la carpeta de persona con nombre recibido y los primeros cuatro caracteres del ID recibido.
- Envía a papelera archivos existentes con el mismo nombre y crea un archivo nuevo desde Base64.
- `doGet` responde `{ok:true}` como comprobación básica del endpoint.

### Hallazgos
1. La clave estática no autentica participantes y, al estar incluida en el frontend, puede copiarse y reutilizarse.
2. No existe validación de sesión, identidad, cuenta activa, edición ni inscripción aprobada.
3. Grupo, nombre, ID y nombre de archivo son datos controlados por el cliente; pueden falsificarse.
4. No hay límites explícitos de tamaño, frecuencia o cantidad de solicitudes/fotos.
5. El contenido se guarda como `image/jpeg` sin verificar firma, MIME real ni decodificación segura de imagen.
6. La operación de reemplazo envía a papelera todos los archivos de ese nombre dentro de la carpeta seleccionada, sin verificar que el solicitante sea su propietario.
7. Los errores se devuelven al cliente mediante `String(err)`, exponiendo detalles internos innecesarios.
8. La búsqueda/creación de carpetas no establece una relación fiable entre UID autenticado y carpeta del participante.
9. El endpoint GET confirma que el script responde, pero no prueba que una solicitud esté autorizada.

### Requisitos para el reemplazo
- Retirar la clave compartida del cliente y revocarla al migrar.
- Exigir token de autenticación verificable en backend.
- Resolver participante y edición desde registros del servidor; ignorar identidad/grupo enviados por el cliente.
- Verificar cuenta activa y estado de inscripción aprobado para la edición solicitada.
- Aplicar límites de tamaño, frecuencia, formato y cantidad; validar el contenido real de la imagen.
- Autorizar cualquier reemplazo usando UID, edición y registro de foto; nunca confiar solo en el nombre del archivo.
- Registrar auditoría de cargas y reemplazos, y devolver errores genéricos al cliente.
- Mantener Drive detrás del backend, con permisos restringidos; no publicar enlaces ni carpetas por defecto.

### Alcance y precaución
Este código no modifica archivos existentes por sí solo durante la auditoría. No se cambió el despliegue productivo ni se alteró el Apps Script. Antes de migrar habrá que revisar también los permisos efectivos de Drive y la configuración de implementación (quién puede ejecutar y quién tiene acceso), sin compartir credenciales ni tokens privados.


## 9. Validación automatizada de backend (2026-11-29)

- GitHub Actions en la rama `auth-access-control`: 45 pruebas unitarias del Worker aprobadas.
- Firebase Firestore Emulator: 8 pruebas de reglas aprobadas.
- Se añadió una prueba criptográfica que genera una clave RSA efímera, verifica la firma RS256 del custom token y comprueba sus claims de Firebase.
- Estas pruebas validan código aislado y reglas en emulador; no demuestran que el Worker desplegado tenga secretos, bindings o permisos IAM configurados.
- El Worker productivo continúa en scaffold y Firestore Rules productivas continúan en denegación total.

## 10. Bloqueos técnicos que siguen impidiendo declarar terminada la migración

1. La interfaz actual del mapa sigue siendo legacy: nombre/grupo, localStorage global y fotos en IndexedDB. No se ha añadido login ni aislamiento de datos por UID/edición.
2. No existe flujo administrativo confiable para aprobar inscripciones, suspender cuentas y administrar ediciones. No hay cuenta administradora ni proceso seguro de custom claims.
3. El endpoint de fotos Apps Script sigue siendo el flujo antiguo y no se puede reemplazar con seguridad sin recuperar y revisar su código/configuración de Drive, además de implementar el backend de fotos.
4. No están provisionados los tres Rate Limiting bindings ni el secreto de servicio del Worker. La alternativa IAM de firma sin clave exportable todavía requiere validación; no generar una clave privada por defecto.
5. No hay entorno de staging completo con cuentas ficticias y datos separados para probar el flujo integral.
6. La migración de datos legacy debe vincular cada respaldo a una identidad verificada y edición aprobada. Los blobs de fotos de IndexedDB requieren migración aparte; no deben importarse automáticamente ni mezclarse entre cuentas.
7. El service worker y la política offline aún no están conectados a una sesión autorizada ni a una revocación fiable.

**Conclusión de seguridad:** no se debe abrir el mapa a participantes reales ni desplegar estas reglas/rutas todavía. La rama de trabajo conserva backend y reglas probadas, pero la experiencia integral, la administración, las fotos y la migración siguen pendientes. Producción permanece sin cambios.
