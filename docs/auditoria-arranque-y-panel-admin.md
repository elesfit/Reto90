# Auditoría de arranque y diseño del panel administrativo — ELESFIT 90

Estado: especificación de implementación en la rama `auth-access-control`. No modifica producción ni habilita endpoints.

## 1. Hallazgos concretos del HTML actual

Auditoría del `mapa/index.html` actual (76.556 caracteres, dos scripts):
- El segundo script inline concentra aproximadamente 44.876 caracteres de lógica de aplicación.
- La inicialización lee inmediatamente `localStorage["elesfit-mapa-v1"]`, crea el objeto de participante si falta y prepara persistencia local.
- La cola de fotos y su envío están conectados a un Apps Script desde el propio navegador. La URL y la clave compartida `elesfit90` forman parte del JavaScript público.
- El perfil, nombre, grupo, progreso, fotos, compras y cola no se derivan de una identidad autenticada.
- El formulario de bienvenida permite empezar con nombre, lugar de entrenamiento y grupo.
- El service worker conserva un shell offline; el HTML heredado no tiene un guard de autorización anterior a la inicialización.
- La aplicación tiene una cantidad considerable de lógica y selectores DOM acoplados al script inline. Insertar un modal de login delante de la bienvenida sin extraer esa lógica no impediría que el script leyera/escribiera el estado antiguo o disparara tareas de fotos.

Conclusión: no es seguro introducir un simple overlay de acceso ni cambiar solo el formulario de bienvenida. La primera modificación funcional debe ser una extracción mecánica del script y una barrera de arranque comprobable, manteniendo la UI actual sin alterar sus funciones.

## 2. Diseño de arranque objetivo

Orden obligatorio de ejecución:
1. Renderizar únicamente el shell estático y el panel de acceso; no cargar la aplicación del mapa.
2. Inicializar Firebase Auth.
3. Recuperar o crear la sesión mediante el cliente de autenticación.
4. Obtener ID token vigente.
5. Autorizar `ELESFIT_90` en Worker.
6. Validar respuesta: `authorized === true`, edición esperada y modo `read-write` o `read-only`.
7. Obtener UID exclusivamente de `firebaseAuth.currentUser.uid`.
8. Abrir el repositorio local namespaced UID+edición.
9. Cargar/sincronizar perfil y progreso remoto.
10. Montar el mapa. En edición finalizada, montar UI con controles de escritura deshabilitados.

Ante 401, 403, error de red, token inválido, respuesta parcial, edición inesperada o excepción: mantener desmontado el mapa, vaciar estado sensible en memoria y mostrar pantalla de acceso/estado. Nunca recurrir al estado local legado como fallback de autorización.

### Módulos propuestos

- `mapa/app-boot.js`: orquestación de sesión y autorización; único punto que puede importar dinámicamente el mapa.
- `mapa/firebase-app.js`: inicialización Firebase SDK y persistencia de sesión.
- `mapa/auth-client.js`: módulo ya implementado para register/login/recovery/authorize.
- `mapa/data/local-store.js`: almacenamiento namespaced por UID+edición y migración.
- `mapa/data/progress-repository.js`: lectura/escritura Firestore con esquema allowlist.
- `mapa/ui/login-view.js`: registro, login, verificación y recuperación.
- `mapa/ui/admin-view.js`: panel administrativo; solo después de que exista backend admin real.
- `mapa/legacy-map.js`: lógica heredada extraída, no evaluada hasta que el boot la autorice.

La extracción debe hacerse en commits pequeños, preservando nombres de funciones y selectores; agregar pruebas de regresión para el estado inicial, navegación, semana, progreso, backup, fotos y service worker antes de eliminar el script inline. No cambiar simultáneamente la lógica de entrenamiento y la arquitectura de sesión.

## 3. Diseño visual del acceso

Identidad ELESFIT:
- Fondo #000000 / superficies #121212.
- Texto #FFFFFF, secundarios #8C8C8C.
- Acción principal #E6454D y profundidad #A13036.
- Oswald para encabezados, Poppins para texto y campos, Teko para el número 90 y datos destacados.
- Composición móvil primero, ancho de lectura limitado, botones grandes, jerarquía simple, sin ilustración ornamental que ralentice la carga.

Pantallas:
- Login: marca, “TU RETO. TU PROGRESO.”, usuario, contraseña, mostrar/ocultar contraseña, entrar, recuperar acceso y crear cuenta.
- Registro: usuario, email privado de recuperación, contraseña, confirmación, aviso de verificación obligatoria y estado “inscripción pendiente de aprobación”.
- Recuperación: username; respuesta visual genérica, sin revelar existencia de cuenta.
- Pendiente: explica que la inscripción está recibida y espera aprobación del entrenador; no presenta el mapa.
- Suspendido/rechazado: mensaje neutro y canal de contacto; sin mostrar datos privados.
- Edición finalizada: mapa histórico de solo lectura, con aviso visible.
- Sin conexión: informa que no se pudo revalidar la autorización; no muestra progreso privado offline hasta implementar y probar una concesión offline segura.

## 4. Panel administrativo: alcance funcional

El panel será una aplicación separada bajo ruta `/admin` o una vista cargada por rol, pero no se confiará en ocultar la ruta. El servidor verificará custom claim `admin` y allowlist administrativa fuera del cliente. No existe aún una identidad admin bootstrap validada, por lo tanto no se deben implementar ni exponer operaciones de mutación antes de esa configuración.

### Inicio / resumen
- Inscripciones pendientes por edición.
- Participantes activos, suspendidos y ediciones finalizadas.
- Actividad reciente y alertas operativas.
- Sin exponer correos privados en listados generales.

### Inscripciones
- Filtros por edición y estado: pendientes, aprobadas, rechazadas.
- Fila: username, nombre visible si existe, fecha de solicitud, edición, estado de verificación de email.
- Acciones: aprobar, rechazar; confirmación explícita y motivo interno opcional.
- Aprobar solo inscripción; no cambia la identidad ni el email.
- Rechazar no elimina automáticamente la cuenta ni destruye datos.

### Participantes
- Búsqueda por username.
- Estado de cuenta: activa/suspendida.
- Historial de inscripciones por edición.
- Acción de suspender/reactivar con motivo y confirmación.
- Suspensión revoca refresh tokens y bloquea el acceso server-side; no depende solo de cerrar sesión en el navegador.

### Ediciones
- Crear nueva edición con ID inmutable, título, inicio, fin y estado.
- Nunca reciclar una edición anterior ni cambiar el ID para reusar inscripciones.
- Activación y finalización con validación temporal; edición finalizada solo lectura.
- Cada edición requiere nueva inscripción/aprobación.

### Auditoría
- Registro append-only de quién, qué, cuándo, sobre qué UID/edición y resultado.
- Nunca guardar contraseñas, tokens, claves, email privado o contenido de fotos en logs.
- No permitir borrar ni editar eventos desde el panel.
- Operaciones administrativas idempotentes y protegidas contra doble clic y concurrencia.

## 5. Contratos backend necesarios (aún no implementados)

- `GET /admin/summary`
- `GET /admin/enrollments?editionId=...`
- `POST /admin/enrollments/{id}/approve`
- `POST /admin/enrollments/{id}/reject`
- `GET /admin/participants?query=...`
- `POST /admin/participants/{uid}/suspend`
- `POST /admin/participants/{uid}/activate`
- `GET /admin/editions`
- `POST /admin/editions`
- `GET /admin/audit`

No implementar un endpoint genérico que acepte paths Firestore o campos arbitrarios. Cada acción debe validar claim admin, allowlist, CSRF/origin, payload estricto, motivo, estado previo, concurrencia y límites de frecuencia. El backend debe usar transacciones o precondiciones updateTime para evitar aprobar dos veces o sobrescribir cambios concurrentes. Toda mutación genera auditoría.

## 6. Pruebas bloqueantes

### Boot y sesión
- Sin sesión: el código de mapa no se importa ni ejecuta.
- Login correcto + autorización aprobada: importa el mapa una sola vez.
- Login correcto + pendiente/rechazado/suspendido: mapa nunca se importa.
- Worker offline, JSON malformado o token expirado: fail closed.
- Logout: desmonta mapa, cancela listeners, vacía estado y bloquea fotos.
- Cambiar de cuenta en el mismo dispositivo: no hay lectura cruzada de localStorage, IndexedDB ni Firestore.
- Edición finalizada: ninguna operación de escritura puede llegar al repositorio.

### Panel admin
- Participante no puede leer summary ni llamar endpoints admin.
- Claim admin sin allowlist no basta; allowlist sin claim tampoco.
- Solo admin puede aprobar/rechazar/suspender/reactivar/crear edición.
- Operaciones repetidas y estados obsoletos se rechazan sin corrupción.
- Auditoría registra éxitos y fallos sin secretos.
- Correo privado no aparece en listados ni logs generales.

## 7. Condición de publicación

No desplegar hasta que extracción, boot guard, autorización, sincronización, migración, fotos, service worker, panel admin y reglas hayan pasado pruebas end-to-end con identidades ficticias. El Worker desplegado y el sitio de producción permanecen sin cambios durante este trabajo.

## 8. Política de transiciones aislada (implementada, sin endpoints)

Se añadió `backend/lib/admin-policy.js` como módulo puro para planificar aprobación/rechazo de inscripciones y suspensión/reactivación de cuentas. Rechaza estados de origen no permitidos, transiciones repetidas, estados desconocidos y motivos ausentes o fuera de longitud. También expresa la condición conjunta de claim administrativo, UID en allowlist y email verificado. Las funciones no autentican, no escriben Firestore y no exponen rutas; siguen siendo obligatorios autenticación, autorización, transacción/precondición y auditoría en la futura capa de servicio. Pruebas unitarias incluidas en `backend/tests/admin-policy.test.js` y CI.


## 9. Esquema de auditoría aislado (implementado, sin persistencia)

Se añadió `backend/lib/admin-audit.js` con un constructor puro de eventos versionados y allowlist estricta. Solo admite acciones administrativas conocidas, resultado, UID actor/destino, edición, transición, código de motivo cerrado, ID de solicitud y timestamp normalizado. Rechaza campos adicionales (incluidos email, notas libres, tokens y metadatos arbitrarios), IDs inválidos y acciones/resultados desconocidos. Los eventos y la transición quedan congelados en memoria. Pruebas unitarias incluidas.

Esto todavía no crea una colección de auditoría, no escribe eventos, no autentica administradores y no ejecuta operaciones administrativas. La futura capa de servicio deberá persistir cada intento/resultado con una estrategia append-only, transacción o precondición de concurrencia, y definir cómo registrar fallos previos a la autorización sin filtrar datos sensibles.
