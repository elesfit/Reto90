# Autenticación por nombre de usuario — ELESFIT 90

Estado: diseño técnico previo a implementación. No hay funciones desplegadas ni proyecto Firebase configurado.

## Decisión de arquitectura

Usar Firebase Authentication como autoridad de credenciales y sesiones, con un endpoint HTTPS en Cloud Functions para permitir el inicio de sesión por nombre de usuario sin revelar el correo real.

Firebase Authentication almacena la contraseña de forma segura. Firestore no almacena contraseñas ni hashes propios.

### Alta de cuenta

1. El cliente envía username, email y password por HTTPS al endpoint de registro.
2. El backend normaliza y valida el username, valida formato del email y política de contraseña.
3. El backend comprueba que el username no esté ocupado mediante una operación atómica/transacción sobre el índice privado.
4. El backend crea la cuenta en Firebase Authentication con email y password. El email queda sin verificar hasta completar el flujo.
5. El backend crea `participants/{uid}` y `usernames/{usernameLower}`; si falla una escritura posterior, ejecuta compensación segura o deja una tarea de reconciliación.
6. Se envía verificación de correo al email real. No se muestra públicamente ni se devuelve en respuestas de login.
7. La cuenta queda `active` o `pendingVerification` según la política final. En ambos casos no obtiene acceso al mapa sin inscripción aprobada.

No permitir que el cliente elija UID, rol, accountStatus o campos administrativos.

### Inicio de sesión

1. El cliente envía username y password al endpoint HTTPS.
2. El backend normaliza el username y busca el UID en `usernames/{usernameLower}`.
3. El backend obtiene el email privado del participante usando Admin SDK; no devuelve ese email al cliente.
4. El backend verifica la contraseña contra Firebase Authentication mediante el endpoint oficial Identity Toolkit `accounts:signInWithPassword` usando el email resuelto y la Web API Key del proyecto.
5. El backend comprueba que el UID autenticado coincida con el UID del índice y que la cuenta no esté suspendida.
6. Si todo es correcto, el backend emite un Firebase custom token con Admin SDK.
7. El cliente utiliza `signInWithCustomToken()` para iniciar su sesión Firebase.
8. Las reglas Firestore validan UID, cuenta e inscripción cada vez que se accede a datos protegidos.

El custom token es temporal para iniciar sesión; Firebase emite la sesión normal del cliente. Nunca registrar username+password ni tokens en logs.

### Recuperación de contraseña

1. El usuario introduce su nombre de usuario, no su correo.
2. El backend resuelve el email privado y solicita a Firebase Auth enviar el correo de restablecimiento.
3. La respuesta al cliente es genérica, exista o no el usuario, para evitar enumeración de cuentas.
4. El enlace se envía únicamente al correo asociado a la cuenta.
5. Aplicar límites por IP y username; no revelar el correo en la respuesta.

### Verificación de correo

- La cuenta debe verificar el correo antes de habilitar funciones sensibles y antes de permitir recuperación confiable.
- El backend debe comprobar el estado de verificación consultando Firebase Authentication; no confiar en un booleano enviado por el cliente.
- La política exacta de acceso a pantallas de perfil/inscripción mientras el correo está pendiente se define en el producto; el mapa permanece bloqueado.

## Endpoints previstos

Todos HTTPS y protegidos con Firebase App Check cuando sea compatible. Los endpoints de credenciales también requieren límites de frecuencia y respuestas genéricas.

| Endpoint | Entrada | Resultado |
|---|---|---|
| `registerAccount` | username, email, password | cuenta creada y verificación enviada |
| `loginWithUsername` | username, password | custom token o error genérico |
| `requestPasswordReset` | username | respuesta genérica; email enviado si corresponde |
| `getMyAccess` | sesión Firebase | estado de cuenta, ediciones e inscripciones propias |
| `adminApproveEnrollment` | UID, editionId, decisión | cambia estado de inscripción; solo admin |
| `adminSetAccountStatus` | UID, estado | activa/suspende; solo admin |

No permitir operaciones administrativas desde Firestore cliente. Los endpoints administrativos verifican custom claim `admin: true` y registran quién hizo el cambio.

## Controles antiabuso

- Normalizar username (trim + minúsculas) y aplicar longitud/caracteres permitidos.
- Índice de username único; transacción para evitar colisiones concurrentes.
- Contraseña con longitud mínima robusta y sin límites artificiales bajos.
- Mensajes de error genéricos para usuario inexistente y contraseña incorrecta.
- Rate limiting por IP y username; retrasos/protección contra fuerza bruta.
- App Check como defensa adicional, nunca como sustituto de autenticación.
- CORS restringido a los dominios oficiales de ELESFIT cuando el endpoint lo requiera.
- Validación estricta de tipos, tamaños y campos.
- No escribir contraseñas, correos privados, custom tokens ni ID tokens en logs.
- Secretos de servidor en Secret Manager o configuración segura del entorno, nunca en GitHub ni frontend.
- No usar una cuenta de servicio descargada ni subir claves JSON al repositorio.

## Consideraciones y límites

- La verificación de contraseña se delega a Firebase Authentication; no se implementa un hash de contraseña casero.
- La función de login debe comprobar que el UID devuelto por Firebase Auth coincide con el UID asociado al username, para evitar inconsistencias.
- Si el usuario cambia su correo, el backend debe actualizar el registro privado y mantener coherencia con Auth.
- Si se elimina una cuenta, se debe liberar el username de forma controlada y respetar retención legal/operativa de progreso.
- La suspensión de cuenta bloquea el acceso a datos mediante reglas y backend; para cortar sesiones existentes también habrá que revocar refresh tokens y comprobar estado de cuenta en operaciones sensibles.
- No existe modo offline antes de una autorización válida. Para modo offline futuro, usar autorización temporal con vencimiento y política de revocación; no confiar indefinidamente en un permiso guardado localmente.

## Criterios de aceptación antes de desplegar

- Dos cuentas no pueden registrar el mismo username con variaciones de mayúsculas/minúsculas.
- La respuesta de login y recuperación nunca revela el email real.
- Usuario/contraseña incorrectos producen respuesta genérica.
- La contraseña no aparece en Firestore, logs, repositorio ni respuestas.
- Cuenta suspendida no recibe sesión nueva ni puede leer progreso.
- Cuenta activa sin inscripción aprobada no puede leer ni descargar el mapa.
- Inscripción aprobada para edición A no habilita edición B.
- Un usuario no puede cambiar su UID, rol, estado o inscripción desde el navegador.
- Las pruebas cubren abuso de frecuencia, username inexistente, correo no verificado, sesiones revocadas y errores parciales durante el registro.

## Dependencias para implementación

Antes de desplegar:
1. Crear proyecto Firebase solo con autorización explícita del propietario.
2. Revisar proveedor Email/Password en Authentication.
3. Confirmar dominios autorizados y URL de recuperación/verificación.
4. Revisar costos y decidir si se habilitará Blaze para Cloud Functions.
5. Configurar emuladores y pruebas automatizadas antes de cualquier despliegue.
6. Crear funciones en una rama de desarrollo, sin credenciales ni secretos en el repositorio.
