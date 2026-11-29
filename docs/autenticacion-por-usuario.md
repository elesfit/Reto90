# Autenticación por nombre de usuario — ELESFIT 90

Estado: diseño actualizado para Cloudflare Workers. Firebase Authentication está configurado; los endpoints aún no están implementados.

La decisión de arquitectura completa está en `docs/decision-auth-worker.md`.

## Decisión de arquitectura

Usar Firebase Authentication como autoridad de credenciales y sesiones, con Cloudflare Worker como backend HTTPS. Firebase Authentication almacena la contraseña; Firestore no almacena contraseñas ni hashes propios.

Firebase Auth no ofrece username/password genérico de forma nativa. El Worker resuelve username mediante índice privado, valida la contraseña con Identity Toolkit REST y devuelve un Firebase custom token. El cliente lo intercambia mediante Firebase JS SDK `signInWithCustomToken()`.

## Alta de cuenta

1. El cliente envía username, email y password por HTTPS al Worker.
2. El Worker normaliza y valida username, email y política de contraseña.
3. El Worker comprueba que username no esté ocupado mediante índice privado y control de concurrencia.
4. El Worker crea la cuenta en Firebase Authentication mediante Identity Toolkit REST.
5. El Worker crea `participants/{uid}`, `privateAccounts/{uid}` y `usernames/{usernameLower}` en Firestore mediante operaciones backend confiables.
6. Si falla una escritura posterior, ejecuta compensación segura o deja una tarea de reconciliación; la cuenta queda sin acceso hasta completar el proceso.
7. Se envía verificación de correo. El correo nunca se muestra públicamente ni se devuelve en respuestas de login.
8. La cuenta no obtiene acceso al mapa sin inscripción aprobada.

## Inicio de sesión

1. El cliente envía username y password al Worker.
2. El Worker normaliza username y busca `usernames/{usernameLower}`.
3. El Worker obtiene el email privado de `privateAccounts/{uid}`; nunca devuelve ese email al cliente.
4. El Worker verifica la contraseña contra Firebase Authentication mediante `accounts:signInWithPassword`.
5. Comprueba que el UID autenticado coincida con el UID del índice, que la cuenta esté activa y que el correo cumpla la política de verificación.
6. El Worker firma un Firebase custom token de vida breve para ese UID.
7. El cliente usa `signInWithCustomToken()` para iniciar su sesión Firebase.
8. Firestore Security Rules validan UID, cuenta e inscripción cada vez que se accede a datos protegidos.

## Recuperación de contraseña

1. El usuario introduce su nombre de usuario, no su correo.
2. El Worker resuelve el email privado y solicita a Firebase Auth enviar el correo de restablecimiento.
3. La respuesta al cliente es genérica, exista o no el usuario.
4. El enlace se envía únicamente al correo asociado a la cuenta.
5. Aplicar límites por IP y username; no revelar el correo.

## Endpoints previstos

| Endpoint | Entrada | Resultado |
|---|---|---|
| `POST /auth/register` | username, email, password | cuenta creada y verificación enviada |
| `POST /auth/login` | username, password | custom token o error genérico |
| `POST /auth/recovery` | username | respuesta genérica; email enviado si corresponde |
| `GET /me/access` | sesión Firebase | estado de cuenta, ediciones e inscripciones propias |
| `POST /admin/enrollments/review` | UID, editionId, decisión | cambia estado de inscripción; solo admin |
| `POST /admin/participants/status` | UID, estado | activa/suspende; solo admin |

Los nombres son rutas propuestas, no endpoints activos.

## Controles antiabuso

- Normalizar username (trim + minúsculas) y aplicar longitud/caracteres permitidos.
- Índice de username único; operación transaccional/condición de creación para evitar colisiones.
- Contraseña con política robusta compatible con Firebase Auth.
- Mensajes genéricos para usuario inexistente y contraseña incorrecta.
- Rate limiting por IP y username; retrasos/protección contra fuerza bruta.
- App Check como defensa adicional, nunca como sustituto de autenticación.
- CORS restringido a dominios oficiales.
- Validación estricta de tipos, tamaños y campos.
- No registrar contraseñas, correos privados, custom tokens, ID tokens ni secretos.
- Secretos de servidor exclusivamente en Cloudflare Worker Secrets, nunca en GitHub ni frontend.
- No guardar ni subir claves JSON al repositorio.

## Consideraciones de seguridad

- La cuenta de servicio usada para Firestore y firma custom token tiene impacto elevado. Debe recibir IAM mínimo compatible, guardarse como secreto del Worker y no utilizarse desde el navegador.
- Firestore REST autenticado como cuenta de servicio omite Security Rules. Las rutas privilegiadas del Worker deben ser cerradas y validadas; el progreso ordinario del cliente usa Firebase SDK bajo Security Rules.
- La suspensión debe bloquear nuevas sesiones y accesos protegidos; revocar refresh tokens para sesiones ya emitidas y comprobar estado en operaciones sensibles.
- La creación en Auth y Firestore no es una transacción única; implementar compensación y reconciliación.
- No existe modo offline antes de una autorización válida. Para modo offline futuro, usar autorización temporal con vencimiento y política de revocación.

## Criterios de aceptación antes de desplegar

- Dos cuentas no pueden registrar el mismo username con variaciones de mayúsculas/minúsculas.
- Login y recuperación nunca revelan email.
- Usuario/contraseña incorrectos producen respuesta genérica.
- Contraseña no aparece en Firestore, logs, repositorio ni respuestas.
- Cuenta suspendida no recibe sesión nueva ni puede leer progreso.
- Cuenta activa sin inscripción aprobada no puede leer ni descargar el mapa.
- Inscripción aprobada para edición A no habilita edición B.
- Un usuario no puede cambiar UID, rol, estado o inscripción desde el navegador.
- Pruebas cubren abuso de frecuencia, username inexistente, correo no verificado, sesiones revocadas y errores parciales.
