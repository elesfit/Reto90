# W0 — Puertas de lanzamiento y revisión de ramas antiguas (03/12/2026)

## Fuente de verdad y alcance

Candidato técnico único: `integration/reto90-launch-dec03` en `9477de5`. La integración local alternativa de W0 es solo evidencia histórica; no se propone otra integración paralela. La rama independiente de este informe no cambia aplicación, datos ni producción. Lanzamiento 01/02/2027; preventa 05/01–18/01 y venta general 19/01–31/01, hora Argentina.

Solo Reto90 activo. EPS es el sistema elegido por Leandro, según ESTADO.md; no confundir su motor candidato con un ranking oficial conectado. Mantener pendientes aprobación de la landing EPS, garantía y premios físicos.

## Evidencia nueva de CI

Run [47078801175](https://github.com/elesfit/Reto90/actions/runs/47078801175), SHA `9477de5b6fb97a6d09899d3ca0494503c6d112b7`: conclusión success, job test 144156971114. Pasaron backend unitario, autenticación y almacenamiento local, inventario, emulador Firestore, smoke navegador sintético, contratos capacidad y EPS (incluye navegador de laboratorio). Resuelve el bloqueo de Chromium que tenía la ejecución local. No prueba servicios reales de staging, sensores físicos ni publicación. Mantener 7/12 (58%) del Reto hasta evidencia de los hitos acordados.

El smoke confirma botones asesorías/tienda deshabilitados, pantalla informativa recetario sin enlace Hotmart, reto restringido para pendiente, fase previa y activo, y restauración/controles con servicios simulados. No es certificación de acceso real ni recorrido integral de módulos en staging. Conservar recetario informativo sin compra, contenido premium o acceso funcional; acordar con W2 si debe quedar también deshabilitada su ficha. No modificar la web pública de recetario.

## Rescate selectivo de ramas

| Rama antigua | Evidencia | Disposición propuesta |
|---|---|---|
| redesign/app-shell-v1 (047dd13) | Cambia principalmente mapa/index.html y sw.js; el asset reto90-hero.webp ya es idéntico (blob ec4edbe). El candidato ya incluye hero, navegación y calendario de 90 días en legacy-app.js; la rama antigua contiene recorrido visual sinuoso y ajustes responsive. | No fusionar HTML/JS antiguo. Claude puede examinar únicamente recorrido, etiquetas y espaciado, sobre componentes actuales y sin sustituir lógica. W2 verifica compatibilidad. |
| feature/ranking-background-steps (91fb00f) | Trae backend D1 anterior, puente ranking antiguo y Android. El candidato posee ranking Firebase, plugin/servicio Android más recientes, capacidades compartidas y tests del contrato. README nativo prohíbe copiar ranking-background.js o activar D1. | No fusionar. Conservar Android actual; prueba física obligatoria. Regenerar un lockfile válido en tarea nativa si W2 no la tiene asignada. |
| mejora/app-acabado-dorado-v1 (f831bdb) | Cambios de CSS dorado y versión de caché; mapa actual ya incluye dorado en logros y elementos activos. | No fusionar ni retroceder caché. Claude revisa diferencias visuales con la marca si aporta valor. |
| mejora/reto90-acabado-premium-v1 (6248809) | Solo index.html de landing. La versión aprobada de main es posterior y Claude prepara ranking EPS. | No reincorporar en bloque; sugerencias visuales solo a Claude. |

No borrar, archivar ni actualizar esas ramas sin decisión de titular. Priorizar lanzamiento por sobre pulido opcional.

## Puertas de aceptación (no son autorizaciones de despliegue)

| Puerta | Fecha objetivo interna | Responsable | Evidencia para cerrar |
|---|---|---|---|
| CI del candidato | 03/12 | W0 | Run mencionado, PASS. |
| Staging integral aislado | 14/12 | W2 + comercial | SHA pinneada, misma configuración pública staging entre web/API; únicamente cuentas ficticias. Registro, verificación, aprobación, sesión, sincronización semanal, controles privados y revocación; probar móvil y escritorio. |
| Módulos de lanzamiento | 14/12 | W2 | Reto único activo; ficha comercial/recetario sin acceso funcional; invalidar sesión y limpiar contenido al cambiar permisos; verificar comportamiento normal de navegación y estados. |
| Comercial / acceso | 22/12 | W1 + W2 | Readiness real sandbox, reconciliación de pagos y cupos, evidencia de aprobación/aviso de acceso; mantener flags reales apagados. |
| EPS | 22/12 | W2 + W3 | Contrato Work2 autorizado, diferenciar declarado/verificado, revisión humana y clasificación provisional; sin premios automáticos ni puntuación por fotos/peso/aspecto. |
| Android/iOS/PWA | 29/12 | W2 | Android físico (permisos, pausa y cambio de día/cuenta); PWA en móvil; documentar limitaciones iOS y qué puede quedar para después. |
| Corte preventa | 04/01 | W0 + titular | Si automatización no está demostrada, elegir plan B desde el primer día; 30 cupos fundador, disponibilidad contabilizada y acceso dentro de 24h. |
| Revisión medio enero | 15/01 | W0 + titular | Mantener plan B si no hay E2E automático confirmado; no cambiar canal sin reconciliación de ventas previas. |
| Cierre previo lanzamiento | 25/01 | W0 + titular | E2E, privacidad/retención, reglamento y garantía aprobados, monitoreo, soporte y procedimiento de reversión. |
| Publicación | Fecha aprobada por titular | Leandro | Autorización explícita y checklist firmado; nunca desde esta rama. |

Fechas internas propuestas para planificación, no nuevas promesas comerciales.

## Plan B manual desde el 05/01 si no hay confirmación sandbox

- Operativo con links Mercado Pago existentes y aprobación administrativa; verificar acreditación en panel oficial antes de aprobar. Nunca usar solo un comprobante enviado por WhatsApp.
- Registro privado mínimo por venta: referencia, tier, importe, hora, estado de verificación y estado de acceso, sin secretos ni datos de salud. Conciliar diariamente ventas/pendientes/cupos, sin duplicar referencias ni dar acceso dos veces. Separar 30 fundador y 70 general; no transferir sobrantes sin decisión.
- No afirmar que existe hoy contador operativo de compras por links externos: el contrato de capacidad refiere sandbox, no ventas reales. Designar a Leandro como responsable operativo o persona que autorice. Mantener cola de excepciones y aviso de acceso en 24 h. No activar checkout automático a mitad de campaña sin reconciliar ventas/reservas por cada canal.
- No aprobar candidatos por mera declaración de pago. Devoluciones/cancelaciones se revisan según política aprobada y registros del proveedor. Nunca reiniciar contadores con ventas previas.

## Handoff

W0: publicar únicamente informe de coordinación en rama propia; mantener registro de evidencia por SHA. W2: staging real y pasos, revisar ficha recetario y migración EPS. W1: readiness sandbox y operación de cupos; definir evidencia antes del 05/01. W3: EPS provisional y proyecciones desde W2; nada oficial. Claude: visuales selectivos y landing EPS con autorización; alinear FAQ, garantía, ranking y premios con el titular. W4: editorial/tienda siguen fuera del alcance activo del estreno.

No iniciar pagos reales, no desplegar, no modificar main, no acceder a datos reales, no publicar premios. 
