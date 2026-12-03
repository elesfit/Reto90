# W3 — Contrato de cierre EPS y seguimiento de WORKs (3/12/2026)

Rama `feature/eps-closure-dec03`, base candidata `9477de5`. No modifica rutas, calendarios de actividad, landing, pagos, permisos ni producción. El EPS vigente elegido por el titular es el de siete categorías; los servicios antiguos 40/30/30 no son una fuente válida de puntos.

## Nuevo contrato para W2

`backend/lib/eps-release.mjs` exporta cuatro funciones puras. W2 debe validar identidad, autorización, cohortes, consentimiento, integridad y revisión actual de los documentos en servidor antes de invocarlas. No aceptar esos controles desde el navegador. Los errores significan indisponibilidad, nunca fallback al 40/30/30.

- `closureWindow({editionId,cohortId,now})`: primera cohorte `ene27`; actividad hasta el 1/5 inclusive, carga excepcional hasta el 2/5 inclusive (sin crear día 91), revisión 3–9/5, provisional desde 10/5, reclamos hasta 15/5 inclusive y revisión final hasta 24/5 inclusive. Hora Argentina. El vencimiento no genera una publicación automática. Las siguientes cohortes necesitan calendario propio aprobado.
- `epsLeaderboard({context,roster,records,now})`: consume roster completo y una única revisión canónica. Calcula únicamente EPS verificado, respeta consentimiento, devuelve alias/rango/puntos provisionales; tras el fin de actividad exige revisión congelada. No reutiliza `rankingProgress` antiguo.
- `reviewedProvisionalResult({context,bundle,now})`: después del 10/5, usa roster congelado y entradas revisionadas compatibles con `prepareFinalClassification`. W2 autentica la congelación, vigencia, completitud, revisión y retirada de consentimiento. No devuelve premios ni referencias internas; no declara resultado definitivo.
- `privateAwardDraft({context,record,now})`: proyección individual con insignias, resumen, categorías y evaluaciones, candidato FINISHER sin necesidad de consentimiento competitivo. No emite certificado ni autoriza un premio; depende de revisión definitiva.

El backend vigente todavía necesita generar/guardar canónicamente planes, observaciones, eventos de revisión, roster y manifiesto; el puente Work2 fuente declarada no acredita puntos. Para W2: integrar la lectura autenticada y la operación administrativa con revisión, retirar la salida antigua del ranking y adaptar UI al rango 0–10.000. No habilitar ni mostrar el ranking 40/30/30 durante la transición. Para W0: integrar rama tras revisar CI; W3 no modifica la rama de integración activa ni la landing de Claude.

## Coordinación verificada

| WORK | Evidencia / dependencia |
|---|---|
| W0 | `integration/w0-stage-dec03` 800c428: incluye landing nueva, corrección de laboratorio y navegación QA; no duplicar cambios. |
| W1 | `commercial-integration-dec02` e3be3b4: capacidad y contrato sandbox; readiness remoto y conciliación aún pendientes; plan B manual. |
| W2 | `fix/staging-artifact-dec03` 2857a8e y `fix/qa-admin-navigation-dec03` dcb77db; APK QA `2c2ccc4` compilada, titular confirmó funcionamiento básico; falta prueba real de candidato, sensor y almacenamiento EPS canónico. |
| W3 | Esta rama: calendario, leaderboard EPS sobre fuente canónica completa, resultado revisado provisional y borrador privado de reconocimiento. 42/42 pruebas EPS; 216/216 backend. |
| W4 | Repositorio privado `elesfit/elesfit-editorial`, último commit observado aa88b81 (prototipos A5); tienda/editorial fuera del módulo activo de lanzamiento. |
| Claude | `main` c435687: landing EPS y placa CHAMPION aprobadas; `claude/textos-app-dec03` y `claude/textos-condiciones-dec03` deben coordinarse con W0/W2. Diseños Awards en curso; placa grande con corona, no trofeo. |

Las pruebas son locales sintéticas; no se modificaron datos de participantes. No se certifica integración remota ni emisión de reconocimientos. Sin cambios al porcentaje formal de hitos.
