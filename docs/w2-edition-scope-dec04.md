# W2 · Separación de ediciones E01/E02

Decisión de calendario registrada por Claude en ESTADO el 4/12/2026. E01 conserva su clave histórica ELESFIT_90 y ene27. Propuesta técnica para E02: ELESFIT_90_2027_E02 y jun27. No reasignar el grupo legado abr27, que comparte rutas con E01.

E02 actividad 7/6/2027 00:00 AR hasta 5/9/2027 00:00 AR (fin inclusivo 4/9), 90 días exactos. Durante la preventa desde 3/5 el acceso a entrenamiento E02 sigue cerrado. E01 se conserva en modo lectura después del 1/5.

Se incorpora un registro de alcance explícito y rutas privadas distintas por edición, aun para el mismo UID permanente. El gate interno verifica token/email, cuenta activa, inscripción aprobada propia, documento de edición y calendario exactos. Solo staging exacto y ELESFIT_E02_ENABLED=true. No se añade ruta HTTP ni se modifica la selección actual.

Próximos pasos de coordinación:
- W0 confirmar los identificadores propuestos y la migración sin tocar documentos históricos.
- W1 usar el identificador E02 separado para inscripción, cupos y cobros/beneficios de mérito; mantener cuentas permanentes.
- W3 configurar alcance y cierre EPS de E02, sin reutilizar reconocimientos E01.
- W2 conectar listado de ediciones por cuenta, selector UI, rutas de progreso y reglas Firestore; persistir siempre con alcance autenticado. Validar el documento E02 requerido (editionId, cohortId, startAt, endAt, status) y conservar E01 legado.

La preparación no habilita E02 en ningún entorno, ni modifica facturación o premios. Incidente Firebase sigue bajo seguimiento W1; no se modifican credenciales, ni despliega producción.
