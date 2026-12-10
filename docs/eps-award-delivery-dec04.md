# W3 — entrega de reconocimientos E01 / 2027

Base `7197aa5`, rama independiente `feature/eps-award-delivery-dec04`. Sigue el cierre confirmado por Leandro y el kit Claude `cec51bc`. No modifica #33 W2, #34 reglas W3, ni #24 condiciones W0/W4. No se emiten certificados, links públicos, envíos ni premios.

## Calendario argentino

- 24/5: disponibilidad de reconocimientos digitales finales y vivo de cierre (solo después de release auténtico y aprobado; no se genera automáticamente por fecha).
- 31/5 inclusive: recepción de datos de envío de premios físicos; a partir del 1/6, seguimiento manual si faltan datos. No se declara pérdida del premio.
- 23/6 inclusive: plazo de entrega física comunicado en el kit. A partir del 24/6, marcar plazo vencido para seguimiento, sin sobrescribir estado de despacho o entrega.

Los hitos de camino siguen su propia regla, sin esperar al 24/5. El alcance es `ELESFIT_90/ene27`; no reutilizar estas fechas, IDs de certificado o concesiones en otra edición. La segunda edición necesita agenda/configuración propia aprobada.

## Contrato W2

`awardDeliveryProjection({context,record,now,grants,documents,fulfillment})` consume la misma concesión MONOLITO actual y el snapshot canónico autorizado. El documento de certificado debe estar emitido, vigente, enlazado a la misma concesión/liberación y revisión, y contener número y referencia privada. Se muestra el número solo al titular autorizado; la referencia de archivo nunca sale de esta proyección. Los cuatro tipos documentales son FINISHER, CHAMPION, ELITE y TOP 5; los reconocimientos especiales conservan su insignia.

El premio físico de los tres niveles competitivos requiere catálogo aprobado aparte y estado canónico de seguimiento. No se solicita ni transmite domicilio desde este módulo. Los gastos de envío, falta de respuesta, consentimiento para nombrar al ganador y política de retención quedan pendientes de bases aprobadas; no inferir consentimiento público del ranking. No hay publicación de nombres ni QR público. W2 implementa documentos y entrega privada con autorización, unicidad de número por edición, concurrencia, revocación, auditoría y referencias de archivo opacas. W0/W4 coordinan condiciones y logística. Para un eventual QR de verificación, usar un identificador opaco independiente del UID/número visible y conservar autorización/consentimiento; no se crea endpoint en esta rama.

La proyección no concede premios ni certifica emisión por sí misma: solo refleja registros de emisión ya autorizados. Mantener flag y release apagados hasta E2E y aprobación efectiva.

Pruebas locales: 73/73 EPS, 218/218 backend general, diff limpio. Sin uso de datos reales, publicación ni despliegue.
