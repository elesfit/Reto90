# W1 — Contrato comercial E02 (inactivo)

Fuente: Claude, `claude/comunidad-kit-dec03`, 5400558, `docs/edicion-2-anuncio-venta.md`.
E02 es ELESFIT_90_2027_E02 / jun27 según W2 #45/#46. Fechas Argentina: venta 3/5–6/6, fundador hasta 16/5, precios personales de podio/Finisher desde publicación oficial del 24/5, reto 7/6–4/9 inclusive. E01 conserva sus rutas y condiciones.

| Oferta | ARS | Diferencia si pagó 33.000 antes del ranking oficial |
|---|---:|---:|
| Fundador público | 33.000 | — |
| General | 42.000 | — |
| Participante E01 | 33.000 | 0 |
| FINISHER | 30.000 | 3.000 |
| TOP 5 (4.º/5.º) | 29.400 | 3.600 |
| ELITE (2.º/3.º) | 21.000 | 12.000 |
| CHAMPION | 0 | 33.000 |

Los descuentos no se acumulan, son personales y no aportan EPS. El cupo de 100 incluye premios gratuitos. Propuesta pendiente de aprobación: personales consumen la asignación general de 70 desde el 3/5, fundador público conserva 30. No se transfieren automáticamente cupos sobrantes.

## Contrato y dependencias

- W2: resolver UID autenticado y obtener inscripción E01 aprobada, cuenta vigente y edición explícita desde el servidor. Cargar contador independiente por edición y reserva única por UID; leer todo en transacción y persistir conjuntamente con revisión y orden. La función pura cuenta reservas pendientes y confirmadas; no libera por tiempo. Confirmación gratuita explícita y autorización de acceso separadas. Completar transiciones/reconciliación persistente antes de activar.
- W3: proporcionar concesión oficial persistida, con revisión y tiempo efectivo de publicación, UID y ámbito E01. El plan privado provisional #39 por sí solo no sirve. Resolver empates y clasificación oficial antes de entregar beneficios. No aceptar rango/beneficio del navegador.
- W1: conservar precios en centavos, conciliar registro aprobado del proveedor con reserva, impedir doble cargo. Registrar obligación de devolución por edición/UID/pago, con historial de devoluciones verificadas y bloqueo transaccional de ejecución concurrente; consultar estado antes de reintentar. El cálculo permite pagos del 24/5 anteriores al instante real de publicación. Ninguna llamada de devolución ni cobro en esta rama.
- W4/W0: mantener bases #24 como borrador y aprobar asignación personal, plazo y medio de devolución. No prometer plazas adicionales si se agota capacidad.
- Seguridad: incidente #42 permanece abierto; #43 es dependencia de liberación. No incluye claves, credenciales ni cambios de producción. No exponer registros privados ni activar rutas, flags o links. La lógica todavía no está conectada a Firestore, Worker ni interfaz.

Pruebas locales: contrato de fechas, prioridad de oferta, identidad, estado oficial, reserva duplicada, cupos independientes y devoluciones/reintentos. Se incluyen en la suite comercial existente de CI.
