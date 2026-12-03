# ESTADO del Reto ELESFIT 90

Archivo de coordinación entre Leandro (dueño), OpenAI Codex (antes "ChatGPT" en este archivo) y Claude Code.
**Regla:** cada IA lee este archivo antes de empezar y lo actualiza al terminar (sección "Registro").

Última actualización: 3/12/2026, OpenAI Codex.

---

## 1. Fecha que manda

- **El reto arranca el 1/2/2027.** Calendario de staging: 1/2/2027 03:00Z → cohorte inicial termina 2/5/2027 03:00Z.
- Faltan unas 8 semanas. Todo se prioriza contra esta fecha.
- Precios: fundador $30.000, general $39.000. Cobro con links de Mercado Pago.
- Ventas: preventa fundador (lista de espera y Comunidad) del 5 al 18/1/2027; inscripción general del 19 al 31/1/2027.

## 2. Qué está publicado (rama `main`)

`main` es lo único que ve la gente en elesfit.com.ar/Reto90:

- `index.html`: página de venta del reto.
- `mapa/`: app "Mi mapa" simple (PWA, sin cuentas de usuario ni servidor).
- `assets/`: fotos, guía de comidas en PDF, imágenes de resultados.

**Nadie publica en `main` sin el OK explícito de Leandro.**

## 3. Mapa de ramas (2/12/2026)

La línea principal de trabajo es una cadena de ramas que se contienen entre sí:

```
main
└─ auth-access-control                 (cuentas, Firebase, Worker, admin)
   ├─ commercial-staging-dec01
   │  └─ commercial-integration-dec02  ← punta de PAGOS (Mercado Pago en pruebas)
   ├─ fix/app-continuity-dec01         ← punta de CONTINUIDAD de la app
   └─ design/elesfit-visual-system-dec02
      └─ feature/eps-experience-staging ← punta más completa (218 archivos, +17.800 líneas)
```

Las tres puntas (`eps-experience-staging`, `commercial-integration-dec02`, `fix/app-continuity-dec01`) **se separaron entre sí** y en algún momento hay que unirlas en una sola.

Ramas con trabajo que **todavía no entró** en la línea principal:

| Rama | Qué tiene sin unir |
| --- | --- |
| `redesign/app-shell-v1` | 24 cambios: rediseño del panel, navegación, calendario de 90 días, imagen 3D del reto |
| `feature/ranking-background-steps` | 14 cambios: contador de pasos nativo Android, ranking diario, compilación Android |
| `mejora/reto90-acabado-premium-v1` | 3 cambios: mejoras visuales de la página de venta |
| `mejora/app-acabado-dorado-v1` | 2 cambios: detalles dorados en la app |

Ramas ya absorbidas (se pueden archivar cuando Leandro quiera): `elesfit-patch-1`, `feature/elesfit90-complete-experience`, `fix/elesfit90-assets`, `fix/elesfit90-assets-optimized`, `docs/staging-runbook` (v1 a v4).

Estado técnico detallado: ver `docs/estado-por-modulo.md` y `docs/continuidad-lanzamiento-2026-12-02.md` en `feature/eps-experience-staging` (hitos del reto 7/12, 58 %).

## 4. Quién hace qué

| Área | Responsable | Ramas |
| --- | --- | --- |
| Servidor, Firebase, Worker, cuentas, admin, pagos, staging, Android | **Codex** | las de la cadena de arriba |
| Página de venta del reto (diseño y textos) | **Claude** | `claude/landing-*` |
| Aspecto visual de "Mi mapa" (sin tocar lógica ni datos) | **Claude**, coordinado con Codex | `claude/visual-*` |
| Textos de la app, mensajes, reglamento en lenguaje claro | **Claude** | `claude/textos-*` |
| Contenido, Reels, comunidad de WhatsApp, lanzamiento | **Claude** (fuera del repo) | — |
| Decisiones, aprobaciones y publicación | **Leandro** | `main` |

## 5. Reglas para trabajar en conjunto

1. **Una rama por tarea.** Nunca dos IAs en la misma rama al mismo tiempo.
2. **Claude crea ramas con prefijo `claude/`**; Codex, con los prefijos que ya usa. Así se ve de un vistazo quién hizo qué.
3. **Nadie toca `main`** sin el OK de Leandro.
4. **No se suben claves, credenciales ni datos reales** de participantes (ver `docs/runbook-staging-seguro.md`).
5. **Al terminar una sesión**, agregar una línea al Registro: fecha, quién, rama, qué quedó hecho y qué falta.
6. **GitHub es la fuente de verdad compartida** (acuerdo 3/12). Antes de empezar cualquier tarea: leer este archivo en `coordinacion/estado`, hacer `git fetch` y revisar ramas, responsables, dependencias y commits recientes.
7. **Al terminar:** actualizar este archivo con los cambios hechos, las pruebas ejecutadas y lo pendiente.
8. **Nada va a producción** (`main`, elesfit.com.ar, `Reto90-staging` → producción) sin autorización explícita de Leandro.
9. Si una tarea toca terreno del otro, se deja anotado en "Pendientes para el otro" en vez de hacerlo.

## 6. Pendientes para el lanzamiento del 1/2 (prioridad)

- [x] **Alcance decidido por Leandro (2/12):** la app sale el 1/2 con **solo el módulo RETO ELESFIT 90 activo**. Asesorías, tienda, recetario y el resto quedan visibles pero bloqueados ("en desarrollo"). Todo el esfuerzo va a automatizar el reto.
- [ ] **Flujo a automatizar, en este orden:** 1) inscripción y pago con Mercado Pago, 2) acceso a la app después del pago, 3) mapa, rutina y registro semanal, 4) medidas y fotos privadas, 5) ranking provisional, 6) pasos en Android.
- [ ] **Plan B sin riesgo:** si el pago automático no está probado a mediados de enero, se lanza con pago por link + aprobación manual desde el panel admin (ya existe y está probada en staging). El participante no nota la diferencia.
- [ ] Confirmar que los módulos bloqueados no se pueden abrir ni por URL (Codex).
- [x] Unir las tres puntas y diagnóstico en una rama candidata de trabajo (Codex): `integration/reto90-launch-dec03`; falta validar CI e integración staging.
- [ ] Decidir qué se rescata de `redesign/app-shell-v1` y `feature/ranking-background-steps` (Codex + Leandro).
- [ ] Publicar staging en `Reto90-staging` y pasar pruebas con cuentas ficticias (Codex).
- [~] Revisar textos y precios de la página de venta antes de anunciar (Claude): revisión hecha el 3/12 en `claude/landing-revision-dec03`; resuelto y publicado en `main` el 3/12 con OK de Leandro.
- [~] Preventa fundador para la Comunidad ELESFIT en enero (Leandro + Claude): borrador en `docs/preventa-fundador-plan.md` (rama `claude/preventa-plan-dec03`); falta que Leandro lo ajuste.

## 7. Pendientes para el otro

- **Para Codex:** candidato único `integration/reto90-launch-dec03`; CI aprobada en 9477de5. Consultar [puertas W0](https://github.com/elesfit/Reto90/blob/docs/w0-release-gates-dec03/docs/w0-release-gates-dec03.md) antes de desarrollar; no duplicar integraciones. Las fechas de venta ya están cambiadas por Claude en `main`, `commercial-integration-dec02`, `feature/eps-experience-staging` y `fix/app-continuity-dec01` (página, `commercial-capacity.js` y tests; todos los tests pasan). **Antes de seguir, hacé `git pull` de esas ramas.** Las ramas viejas o archivadas todavía tienen las fechas anteriores (14/12 y 4/1): si se rescata algo de ellas, tomar las fechas de `main`.
- **Para Claude:** —
- **Para Codex (bloqueante, 3/12, Claude):** (1) **El ranking de la rama candidata usa la fórmula vieja.** `backend/lib/ranking-policy.js` (40 % fotos/medidas, 30 % fuerza, 30 % cumplimiento) es lo que importan `ranking-service.js` y `admin-service.js`; los módulos `eps-*.mjs` existen pero no están conectados al servicio. Leandro decidió que **rige el EPS**, así que hay que conectarlo antes del lanzamiento o avisar si no llega. (2) `integration/reto90-launch-dec03` está 16 commits detrás de `main`: el `index.html` raíz es la landing vieja (40/30/30, sin plazos ni garantía nueva). Hay que mergear `main` antes de publicar, para no volver atrás la landing. (3) Integrar `claude/textos-app-dec03` (4 textos de la app, solo cadenas; tests en verde).
- **Para Codex (3/12, Claude):** integrar en `mapa/legal.html` las condiciones comerciales de `docs/condiciones-comerciales-borrador.md` (rama `claude/textos-condiciones-dec03`), manteniendo el aviso "no vigente" hasta el OK de Leandro. **Leandro eligió que el formulario de arrepentimiento lo arme Codex en la app** (página pública, sin login, que entregue número de trámite y avise a Leandro; detalle en el doc). Cuando exista, avisar la URL para cambiar el enlace de la landing.
- **Para Leandro:** presupuesto y proveedor de los Awards físicos (aprobados); segundo admin más adelante. Condiciones comerciales: falta el **domicilio** y **inscribirse en el monotributo antes del 5/1** (hoy sin situación fiscal y se ofrece factura a pedido). Sin asesor legal: conviene una consulta única. El botón de arrepentimiento ya está publicado (provisorio por WhatsApp).

## 7b. Estado de ramas al 3/12/2026 (verificado en GitHub)

- Hay actividad de Codex del 3/12 que el mapa de la sección 3 no mostraba: `fix/app-continuity-dec01` (capacidades compartidas Android/iOS/PWA, integró el diagnóstico comercial) y `staging/readiness-diagnostic-dec02` (botón admin de preparación y APK Android aislado).
- Ninguna de las cuatro puntas contiene a otra. Distancia contra `fix/app-continuity-dec01`: `eps-experience-staging` 16 atrás / 39 adelante; `commercial-integration-dec02` 6 / 8; `staging/readiness-diagnostic-dec02` 5 / 1.
- Sin unir a `fix/app-continuity-dec01`: `redesign/app-shell-v1` (24), `feature/ranking-background-steps` (14), `mejora/reto90-acabado-premium-v1` (3), `mejora/app-acabado-dorado-v1` (2).
- `main` está en `7a2735c` (fechas de preventa). `ESTADO.md` vive solo en `coordinacion/estado`, no en `main`.
- Rama nueva `claude/reto-fechas` = `main` (ya publicada).

## 8. Registro

| Fecha | Quién | Rama | Qué se hizo / qué falta |
| --- | --- | --- | --- |
| 2/12/2026 | Claude | `coordinacion/estado` | Creé este archivo con el mapa de ramas y el reparto de tareas. Falta que Leandro decida el alcance de la primera cohorte. |
| 2/12/2026 | Claude | `coordinacion/estado` | Leandro decidió: solo el módulo Reto activo el 1/2, el resto bloqueado. Agregué el orden de automatización y el plan B de aprobación manual. |
| 2/12/2026 | Claude | `claude/reto-fechas` | Moví las fechas de preventa en la página de venta (fundador 5-18/1, general 19-31/1). Falta el backend (Codex) y el OK de Leandro para publicar. |
| 2/12/2026 | Claude | `main`, `commercial-integration-dec02`, `feature/eps-experience-staging`, `fix/app-continuity-dec01`; web `links/` | Publiqué las fechas nuevas de venta (fundador 5-18/1, general 19-31/1) en la página del reto y en /links. Las cambié también en el backend y los tests de las tres puntas; todos los tests pasan. |
| 3/12/2026 | Claude Code | `ccr-763cddaa-iwa6pr` | Nuevo acuerdo de trabajo (Codex + Claude Code, GitHub como fuente de verdad, nada a producción sin Leandro). Verifiqué ramas en GitHub y agregué sección 7b con el estado real. Solo documentación: no corrí tests ni toqué código. Pendiente: Codex unir las puntas; Claude puede empezar revisión de textos y precios de la página (rama `claude/landing-*`) cuando Leandro lo pida. |
| 3/12/2026 | Claude Code | `claude/landing-revision-dec03` (sin publicar en `main`) | Revisé la landing: precios ($30.000/$39.000), fechas (5-18/1, 19-31/1, inicio 1/2), cupos (30+70) y lógica de fases son coherentes entre sí. Único cambio: aclaré 'sin suscripción' vs cuotas de tarjeta. Prueba: sintaxis del script verificada con `node --check`; no probé en navegador. **Pendientes de Leandro:** (1) la garantía del 80 % no dice cómo ni hasta cuándo se reclama; (2) la página no dice cuándo termina el reto (90 días desde el 1/2 = 1/5); (3) el FAQ de pago dice 'mandame el comprobante por WhatsApp', correcto para el plan B manual pero hay que cambiarlo si el pago automático entra. |
| 3/12/2026 | Claude Code | `claude/landing-revision-dec03` (sin publicar en `main`) | Leandro resolvió los 3 puntos. (1) Garantía: pedido por WhatsApp hasta el **8/5/2027** (7 días tras terminar), revisión de registros en la app, respuesta en **5 días hábiles**, devolución por el mismo medio de pago. Plazo y procedimiento los propuse yo: **Leandro debe confirmarlos**. (2) Fin del reto: 1/5/2027 en el texto principal y en el FAQ. (3) FAQ de pago neutral: vale para plan B y pago automático; **hay que reemplazarlo si el acceso no llega solo tras el pago**. Prueba: `node --check`; sin prueba en navegador. Pendiente de Codex: el backend debe poder dar acceso tras el pago y avisar del acceso. |
| 3/12/2026 | Claude Code | `claude/landing-revision-dec03` → `main` | Leandro confirmó los plazos de garantía y autorizó publicar. Agregué FAQ de plazos propuestos por mí: inscripción cierra 31/1 23:59, acceso en 24 h tras el pago, arrepentimiento 10 días corridos con devolución 100 %, devoluciones acreditadas en hasta 10 días hábiles. **Pendiente de Leandro:** validar el arrepentimiento y las devoluciones con su contador o asesor legal. **Pendiente de Codex:** el acceso en 24 h se cumple con el plan B manual o con la automatización. Landing publicada en `main`; sin prueba en navegador. |
| 3/12/2026 | Claude Code | `claude/preventa-plan-dec03` (sin publicar en `main`) | Landing verificada por Leandro en producción. Escribí el borrador del plan de preventa: calendario 21/12→1/2, mensajes de WhatsApp y 6 requisitos previos (link fundador, conteo de 30 cupos, acceso en 24 h, qué pasa si se agotan, quién atiende, validación legal). Solo documentación; días de semana verificados. **Para Codex:** confirmar si el 5/1 hay pago automático o plan B manual y cómo se ve el conteo de cupos en el panel admin. |
| 3/12/2026 | Claude Code | `claude/textos-reglamento-dec03` (sin publicar en `main`) | Leí `docs/eps-reglamento-v1.md` y `docs/eps-awards-reglamento.md` (rama `feature/eps-experience-staging`) y escribí `docs/reglamento-lenguaje-claro-borrador.md`. **Hallazgo:** la landing en `main` promete ranking 40 % fotos y medidas / 30 % fuerza / 30 % cumplimiento, campeón = 'mayor cambio', captura semanal de pasos, y premios (remera, placas); el EPS candidato prohíbe puntuar fotos/peso/aspecto y exige aprobación de Leandro para anunciar premios. Hay que decidir cuál rige y alinear landing, app y reglamento. No toqué la landing. Solo documentación. |
| 3/12/2026 | OpenAI Codex | `integration/codex-launch-dec03` (local, no publicada) | Integré continuidad, EPS, comercial, diagnóstico y landing aprobada de main. Commit local `54e8af8`; 255/255 backend y 126/126 mapa/nativo/diseño sin navegador. Inventario y sintaxis correctos. Pendientes: CI, navegador, emulador y staging integrado. Push bloqueado por falta de autenticación Git en el entorno; la rama todavía no existe en GitHub. No desplegué ni modifiqué main. |

| 3/12/2026 | OpenAI Codex | `integration/reto90-launch-dec03` | Integré continuidad, comercial, EPS y diagnóstico en rama independiente; preservé landing aprobada `2887c55`. Commit GitHub `9477de5`, árbol idéntico al probado localmente. Backend 216/216, EPS/capacidad/frontend 157/158 (Chromium local ausente), Android 8/8, inventario y diff aprobados. CI configurada únicamente para pruebas; falta validar navegador/emulador, staging real y dispositivo. Ranking oficial y pagos reales siguen bloqueados; queda decisión de Leandro sobre reglamento. Ver `docs/integration-launch-dec03.md`. Producción intacta. |
| 3/12/2026 | Codex (W0) | `integration/reto90-dec03` (local; verificación independiente) | Verifiqué las cuatro puntas remotas y confirmé en integración aislada que los únicos conflictos fueron en admin (se preservaron las protecciones de continuidad) y landing (se conservó exactamente la versión aprobada de `main`, `2887c55`). Commit local `8536318`. Pruebas: 216/216 backend y 157/158 adicionales; la única no ejecutable fue el navegador por Chromium ausente. Inventario correcto. Push rechazado porque falta autenticación Git; no se creó rama remota ni se publicó. Para evitar duplicación con `integration/codex-launch-dec03` del otro Work, consolidar un único candidato remoto cuando se restablezca acceso, sin modificar ramas activas. Mantener EPS provisional y el plan B manual hasta validación. |
| 3/12/2026 | Claude Code | `claude/landing-ranking-eps-dec03` (sin publicar en `main`) | **Decisión de Leandro: rige el EPS de Codex** (las reglas de la landing no eran modificaciones suyas). Alineé la landing: puntaje por las 7 categorías, sin fotos/peso/aspecto, "mayor puntaje" en vez de "mayor cambio", pasos manuales permitidos, ranking provisional, controles con fotos opcionales y garantía ligada a metas personales. `node --check` OK; sin prueba en navegador. **Pendientes de Leandro:** OK para publicar; premios físicos (la landing aún promete remera y placas, Awards pide aprobación explícita); confirmar el nuevo criterio de garantía; plazo de revisión del cierre. |
| 3/12/2026 | Codex (W0) | `docs/w0-release-gates-dec03` | Candidato técnico único confirmado `integration/reto90-launch-dec03` (9477de5). CI [47078801175](https://github.com/elesfit/Reto90/actions/runs/47078801175) PASS: backend, cliente, Firestore Emulator, navegador y EPS/capacidad. Revisé las cuatro ramas antiguas: no fusionarlas en bloque; asset hero idéntico, Android actual más completo y D1 antiguo incompatible, visuales selectivos a Claude. Informe y puertas de lanzamiento en `docs/w0-release-gates-dec03.md` (728cdf9), con decisión de pago 04/01 antes de preventa y plan B manual, responsables y E2E pendientes. El smoke confirma bloqueos de botones y ficha recetario sin compra; falta validación integral real en staging. Se mantiene 58% de hitos. EPS elegido por Leandro; landing y premios aún requieren aprobación. No desplegué ni modifiqué main. |
| 3/12/2026 | OpenAI Codex | `docs/validation-reto90-dec03` | Validación independiente del candidato `9477de5`: árbol local/remoto idéntico, CI 47078801175 íntegramente PASS (incluye navegador EPS y emulador). Último frontend staging real, run 47019893270, checkout `fc2bf09`, no candidato. Detecté que empaquetado actual no excluye `mapa/design-lab/`; W2 debe excluir laboratorio y probar artefacto antes de despliegue coordinado Worker/frontend. Pendiente E2E real y sensor físico; informe `docs/validation-reto90-dec03.md`. No desplegué ni cambié producción. |
| 3/12/2026 | Claude Code | `claude/landing-ranking-eps-dec03` → `main` | Con OK de Leandro publiqué la landing alineada al EPS. Premios: ahora son reconocimientos (CHAMPION, ELITE, TOP 5) y certificado; se quitaron remera y placas; ELESFIT Awards queda como opción sin prometer. Garantía confirmada por Leandro (metas personales acordadas). Plazos de cierre, propuestos por mí y publicados en el FAQ: fin 1/5, carga hasta 2/5 23:59, revisión 3–9/5, resultado provisional 10/5, reclamos hasta 15/5 (respuesta en 5 días hábiles), definitivo a más tardar 24/5. `node --check` OK; días de semana verificados; sin prueba en navegador. **Para Codex:** el sistema debe poder cumplir esos plazos (cierre de carga 2/5 23:59, vista de resultado provisional el 10/5, canal de reclamos). Reglamento en lenguaje claro actualizado en `claude/textos-reglamento-dec03`. |
| 3/12/2026 | Claude Code | `claude/premios-comunidad-dec03` (sin publicar en `main`) | Borrador `docs/premios-y-comunidad-plan.md`: premios en 4 capas (camino, Finisher con informe personal, mérito, Awards físicos opcionales con tope 8–10 % de lo recaudado), videollamada semanal (recomendado Zoom de pago; plan B Meet), Comunidad de WhatsApp con ritmo semanal, niveles de automatización y plantillas. Solo documentación. Datos de precios y límites tomados de búsquedas web; **verificar antes de contratar**. **Para Codex:** consentimiento de WhatsApp en la inscripción, notificaciones silenciables, insignias/informe personal. **Para Leandro:** 6 decisiones listadas al final del documento. |
| 3/12/2026 | Codex (W2) | `fix/staging-artifact-dec03` | Corregí empaquetado de candidato `9477de5`: excluye íntegramente `mapa/design-lab/` desde buildStaging, incluidas demos/fixtures internos, sin afectar entradas mapa/admin/PWA ni workflow actual. Commit `2857a8e`, [PR #14](https://github.com/elesfit/Reto90/pull/14) borrador hacia candidato único. 255/255 backend y 126/126 cliente/nativo/diseño sin navegador; build completo con configuración sintética inspeccionado, lab ausente. Pendiente W0 integrar tras revisión y CI; W2 staging E2E con versión revisada. Landing EPS ya publicada por Claude según registro previo; su actualización de calendario de cierre requiere coordinación aparte. Sin despliegue ni cambios a producción. |
| 3/12/2026 | Claude Code | `claude/premios-comunidad-dec03` (sin publicar en `main`) | Actualicé `docs/premios-y-comunidad-plan.md` con decisiones de Leandro: videollamadas gratis con Google Meet, 50 min, domingos 19:00 (13 sesiones + cierre 9/5 + ceremonia 30/5); WhatsApp 100 % gratis (Business app, Calendar, Forms, notificaciones de la app; sin API de pago); votación opcional "Compañero/a del reto" (18–25/4, sin efecto en ranking); plan de segundo admin y plan B. Muestra visual de premios (digital y físico, con calculadora de presupuesto) en un artefacto privado. Solo documentación. **Verificar:** que Meet gratis no trae grabación (fuente de terceros) y que un invitado sin cuenta de Google puede entrar. **Para Codex:** notificaciones de la app para misiones y check-ins; casilla de consentimiento de WhatsApp en la inscripción. |
| 3/12/2026 | Codex (W2) | `qa/android-candidate-dec03` | Preparación APK QA solicitada por Leandro: rama individual basada en `2857a8e` (candidato + exclusión laboratorio); commit `2c2ccc4` habilita únicamente CI Android de pruebas. [Run 47087314647](https://github.com/elesfit/Reto90/actions/runs/47087314647) en curso. APK con identidad staging y URL remota de staging; no confundir build nativo con despliegue del frontend candidato. No se publicó nada en producción. |
| 3/12/2026 | Codex (W2) | `qa/android-candidate-dec03` | [CI Android 47087314647](https://github.com/elesfit/Reto90/actions/runs/47087314647) PASS, APK debug y AAB sin firma de distribución generados desde `2c2ccc4`. APK entregada al titular, 4.059.776 bytes, SHA256 `ee0cbbefc0f7f42f3a050608ccbb189b982d0c86c8be7902971e2f7e9a721eea`; comprobado ZIP intacto, appId `com.elesfit.reto90.staging` y URL HTTPS staging. CI previa del candidato PASS, pruebas parche 381/381 locales. No desplegado frontend/Worker nuevo: la APK apunta al staging actualmente publicado; falta E2E de candidato con SHA coordinada y prueba física de sensor. Nada de producción ni publicación en tiendas. |
| 3/12/2026 | Claude Code | `claude/premios-comunidad-dec03` (sin publicar en `main`) | Leandro aprobó los Awards físicos y autorizó todas las ideas. Catálogo: trofeo CHAMPION (2 con reserva), placas de cristal ELITE/TOP 5 (6), remeras con título en la espalda (6) y medalla FINISHER opcional; tope propuesto 10 % de lo recaudado. Segundo admin: pendiente, para después. Escribí `docs/prompts-diseno-premios.md` (13 prompts para ChatGPT: estilo base, trofeo, placas, remera, medalla, certificado, insignias, informe, Salón de la fama, anuncio, packaging, imagen de campaña y mensaje a proveedores) y actualicé el artefacto con mockups y calculadora. Solo documentación; no se tocó la landing. **Pendiente de Leandro:** presupuesto y proveedor; OK para anunciar los premios físicos en la landing. **Para Codex:** emisión de insignias, certificado e informe desde datos del EPS (diseños finales a definir). |
| 3/12/2026 | Claude Code | `claude/premios-comunidad-dec03` (sin publicar en `main`) | Leandro aclaró que los ejemplos visuales y mockups de los premios son una tarea para ChatGPT. Actualicé `docs/prompts-diseno-premios.md`: cada uno de los 11 prompts de diseño pide ahora sus ejemplos visuales y mockups, y agregué el prompt 13 (tablero final con todo el set). Los mockups que armé yo en el artefacto quedan solo como referencia de composición. Solo documentación. **Pendiente de Leandro:** correr los prompts en ChatGPT y elegir diseños. |
| 3/12/2026 | Claude Code | `claude/premios-comunidad-dec03` | Revisión final de `docs/prompts-diseno-premios.md` antes de que Leandro lo pase a ChatGPT: corregí cantidades del prompt 12 (trofeos 2, placas 6, remeras 6), contradicciones (sin personas vs mano de escala, texto inventado vs nombres de ejemplo, fondo negro vs transparente, fecha fija del certificado), placas 2.º/3.º y 4.º/5.º, versión del anuncio sin medalla, y agregué consejos de uso (una imagen por respuesta, tamaños en píxeles). Artefacto actualizado. Solo documentación. |
| 3/12/2026 | Codex (W2) | `fix/qa-admin-navigation-dec03` | Titular confirmó APK funciona en teléfono pero opciones bloqueadas. Código separa inscripción participante (pendiente/bloqueado, prelaunch si aprobada hasta inicio) de administración real en `/mapa/admin/`; rol admin no habilita rutinas del participante. Añadí acceso directo QA visible en shell solo para configuración staging exacta con explicación; permisos servidor sin cambios. [PR #15](https://github.com/elesfit/Reto90/pull/15), commit `dcb77db`, 115/115 cliente/nativo y 255/255 backend local, sintaxis smoke OK; CI navegador y despliegue coordinado pendientes. Para validar admin ahora: https://elesfit.com.ar/Reto90-staging/mapa/admin/ con cuenta QA autorizada. Para rutina activa usar calendario de pruebas aislado, no adelantar calendario real ni dar permisos por interfaz. No despliegue. |
| 3/12/2026 | Claude Code | `claude/premios-comunidad-dec03` | Armé el paquete para ChatGPT: `docs/brief-chatgpt-premios.md` (un solo prompt al principio + contexto, catálogo, guía de marca, reglas y 13 pedidos) y un zip entregado a Leandro con el brief, el logo, 9 referencias de la landing en PNG, capturas de la landing y material de apoyo. El pedido de insignias ahora sigue las medallas que ya usa la landing (bronce/plata/oro con cinta roja). Solo documentación; el zip no se sube al repo. |
| 3/12/2026 | Claude Code | `claude/textos-app-dec03` (desde `integration/reto90-launch-dec03`) | Revisé los textos que ve el participante en la candidata. Cambié 4 textos para alinearlos al EPS y a la landing: criterios del ranking (7 categorías + 'peso, fotos y aspecto no suman'), '13 semanas · 3 fases y cierre', día 90 'Pruebas finales y control del día 90' y botón de controles 'Completar control'. Pruebas: backend `npm test` 216/216, cliente 106/106, inventario OK, smoke de navegador OK; no corrí las reglas de Firestore (requieren Java y emulador). **Hallazgo bloqueante para Codex:** el ranking real sigue calculando 40/30/30 y la rama candidata tiene la landing vieja (ver sección 7). |
| 3/12/2026 | Claude Code | `claude/textos-condiciones-dec03` (desde `main`) | Redacté en lenguaje claro las condiciones comerciales del Reto 90 para `legal.html` (precio, cupos, pago, arrepentimiento, garantía, devoluciones, ranking y plazos, salud, acceso, cambios, reclamos), tomadas de la landing publicada y del reglamento, sin promesas nuevas. Marqué lo que falta decidir y dejé notas legales (botón de arrepentimiento, datos del proveedor, factura). Pruebas: solo documentación, verifiqué fechas y cifras contra la landing de `main`. |
| 3/12/2026 | Claude Code | `claude/textos-condiciones-dec03`, `claude/landing-arrepentimiento-dec03` (desde `main`) | Completé las condiciones comerciales con las respuestas de Leandro (titular, CUIT, contacto, precio final, factura a pedido, edad 18 o 16–17 con autorización, cesión hasta el 31/1, sin devolución por expulsión salvo ley, acceso hasta el 31/5, premios físicos a confirmar). Agregué en el pie de la landing el enlace "Botón de arrepentimiento", provisorio por WhatsApp hasta que Codex haga el formulario. **No publicado.** Pruebas: captura del pie en 390 y 1280 px, sin desborde horizontal. |
| 3/12/2026 | Claude Code | `main` (aac3715, con OK de Leandro) y `claude/premios-comunidad-dec03` | Publiqué en la landing el enlace "Botón de arrepentimiento" (fast-forward de `claude/landing-arrepentimiento-dec03`; despliegue de aac3715 confirmado por la API de GitHub). Corrección de Leandro: **el 1.er puesto recibe una placa CHAMPION más grande (30 x 22 cm, con corona), no un trofeo**. Actualicé el plan, los prompts, el brief para ChatGPT (con una regla nueva), el zip (sin la imagen del trofeo) y la muestra visual (v5). La landing todavía muestra el trofeo: pendiente del OK de Leandro. |
| 3/12/2026 | Claude Code | `main` (56da930, con OK de Leandro) | Landing: la tarjeta CHAMPION muestra la placa con corona (`assets/v/placa-champion.webp`, armada con `placa.webp` + `corona.webp`) en lugar del trofeo. En el hito "Día 90" el trofeo se cambió por el certificado. La landing ya no usa `trofeo.webp`. Pruebas: capturas en 1280 y 390 px, sin desborde; despliegue confirmado. Nota para Codex: `integration/reto90-launch-dec03` sigue atrás de `main`. |
