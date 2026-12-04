# W2 — conexión MONOLITO a sesión autorizada (3/12/2026)

Base candidata `7197aa5` incluye #26/#31 por #32 y #30, sin duplicar catálogo ni reglas W3. `EPS_CANONICAL_READ_ENABLED` y `EPS_MONOLITO_PREVIEW_ENABLED` requieren activación explícita en staging; permanecen apagados. `GET /v1/reto90/eps/self` devuelve opcionalmente proyección mínima de MONOLITO E01 calculada por W3 sobre snapshot propio revisionado vigente. En esta fase lista explícitamente vacía de concesiones: puede mostrar candidatos pendientes, nunca arte ganado ni puntos extra. No presentar preview como emisión o resultado oficial.

Cliente consulta por sesión vigente (sin UID en URL, sin caché), monta renderer existente en Ranking solo staging/ene27, conserva pantalla sin ranking legado y limpia datos al salir, ocultar pestaña o desmontar sesión; descarta respuestas tardías. CSS existente y caché shell v14. Android/PWA usan la misma vista web.

Pendiente antes de activar: escritor/revisión de evidencia autorizado, concesiones revisionadas con reglas/consentimientos y release actual, revisión W3 de Semana/Fases/Compañerismo, pruebas CI/navegador y staging con cuentas ficticias. No se crean ni emiten premios o certificados, no se toca producción.
