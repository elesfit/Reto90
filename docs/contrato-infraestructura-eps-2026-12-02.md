# Contrato de infraestructura para los tres Work · 2026-12-02

## Responsabilidades

- Infraestructura funcional (este Work): identidad Firebase, inscripción/autorización, registros propios, consentimiento, almacenamiento, revisión y recuperación. Es el origen de los datos, no de la puntuación.
- Comercial (Work 1): órdenes y webhooks Mercado Pago, conciliación comercial y decisión de habilitación a través del contrato auditado de inscripciones. No escribe directamente progreso ni interpreta actividad física.
- EPS (Work 3): interpretación del rendimiento, misiones, puntos, récords, ranking oficial, gamificación, premios y diseño visual. No concede inscripción ni escribe los registros fuente. El ranking provisional anterior se conserva como legado; no se amplía ni se presenta como oficial.

## Identidad, calendario y aislamiento

Staging: Firebase `elesfit-90-staging`, Worker `elesfit-90-api-staging`, API `https://api-staging.elesfit.com.ar`, frontend `https://elesfit.com.ar/Reto90-staging/mapa/`. Producción es una frontera separada. No copiar usuarios, secretos o registros reales. Identidad vinculante: UID verificado, edición `ELESFIT_90`, grupo autorizado (`ene27` o `abr27`); no usar nombre, correo, reloj del dispositivo ni grupo local como autoridad. Inicio del primer grupo: 2027-02-01 00:00 Argentina; duración 90 días. El servidor decide ventanas efectivas según edición, inscripción y estado de cuenta.

## Interfaces de lectura y escritura existentes

| Contrato | Datos | Estado |
|---|---|---|
| `GET /v1/platform/access` | estado, edición, grupo, fechas y hora servidor | probado en staging real con QA |
| `GET/POST /v1/reto90/initial-control` | nombre, modalidad, peso, cintura, cadera, revisión, consentimiento; objetivo opcional | publicado; objetivo y medidas verificados en staging con QA |
| `GET/POST /v1/reto90/current-goal` | objetivo actual, revisión, consentimiento | publicado; creación, cambio y recuperación verificados en Firebase staging real con QA |
| `GET/POST /v1/reto90/assessment?day=1,30,60,90` | modalidad de evaluación, medidas, pruebas, revisión, consentimiento | publicado; probado con almacenamiento simulado y bloqueo de prelanzamiento real; escritura activa pendiente |
| `GET/POST /v1/reto90/weekly-progress?week=1..13` | sesión, hábito, pasos, check-in, cargas y series; revisión de Firestore | publicado, flag de staging habilitado; pendiente prueba real en ventana autorizada |
| `editions/ELESFIT_90/participants/{uid}/progress/week-NN` | schemaVersion, groupId, payload, updatedAt | privado; Worker-only, una revisión por semana |

Las escrituras revisionadas requieren `revision:null` solo para creación; posteriores requieren revisión actual y comparación atómica. Una colisión devuelve 409; conservar las dos copias y nunca decidir por el reloj local. Ausencia de dato no equivale a cero ni a eliminación. No duplicar eventos por reintento. No habilitar los flags ni alterar secretos en producción. Las reglas de staging publicadas actualmente cierran el acceso directo de clientes: mantener este límite mientras el Worker sea el único escritor de registros sensibles.

## Registro de entrenamientos

Formato `loads` existente: `rutina|ejercicio|semana` (legado, sin sesión individual atribuible). Extensión en la rama: `rutina|ejercicio|semana|slot`, índice de sesión 0=Lunes, 1=Miércoles, 2=Viernes, 3=Sábado opcional. Ejercicio es índice cero basado en la rutina, no identificador global; rutina+índice necesitan traducción al catálogo versionado antes de interpretar récords. Las semanas 1–4, 5–8 y 9–12 usan las fases A/B alternadas; solo fase 3 admite C opcional; semana 13 contiene A/B reducidas y control final, no un tercer entrenamiento. Un ejemplo válido de dos ocurrencias distintas es `f1a|0|1|0` y `f1a|0|1|2`.

Cada carga puede contener `load` (cadena resumen) y `sets` (array posicional de hasta 12 elementos, nulos permitidos para conservar posiciones), cada serie `{kg:string,reps:string,done:0|1|boolean}`. Son declaraciones del participante, no medición certificada. No inferir récord a partir de una carga resumen o duplicar datos legacy como sesiones. Distinguir modalidad y contexto del entrenamiento antes de comparar; la captura de modalidad por sesión queda pendiente. Los consumidores antiguos no entienden claves de cuatro partes: desplegar frontend y Worker compatibles en conjunto. El código nuevo permanece restringido a staging.

## Datos para EPS: propuesta de interfaz, no API publicada ni motor

El Work 3 podrá consumir snapshots autorizados con identidad/edición/cohorte, semana, revisión, fecha servidor, versión de esquema y fuente. Los identificadores deterministas serán por edición, UID, semana, slot, ejercicio y posición de serie; por día absoluto 1–90 para hábitos/pasos; por control programado para evaluación. El estado actual de un registro se reemplaza solo con revisión comprobada; el consumidor procesa cambios idempotentemente por identidad y revisión. No exponer UID, fotos, medidas ni objetivos ajenos al navegador de otros participantes. Sin acceso directo a Firestore desde EPS cliente.

Eventos futuros (a acordar entre Work, todavía no emitidos): `enrollment.status_changed`, `profile.goal_changed`, `training.week_saved`, `activity.day_saved`, `assessment.saved`. Envelope recomendado: `eventId`, `schemaVersion`, `eventType`, `editionId`, `groupId`, `participantId`, `subjectId`, `revision`, `recordedAt`, `source`, `verificationStatus`. Solo eventos del servidor después de persistir, sin JWT ni email, fotos o secretos; acceso entre servicios autorizado por separado. EPS decide interpretación; no recibe puntuación de esta infraestructura.

Pasos actuales: el respaldo semanal incorpora opcionalmente `habits.stepSources` (siete posiciones, `null`, `manual`, `web-motion`, `android-sensor`, `legacy`) y `habits.habitRecorded` (siete booleanos). Sin fuente, un cero antiguo sigue siendo desconocido; cero con fuente manual es un registro explícito. `habitRecorded=false` significa que no hay declaración identificable, no incumplimiento; con `true`, `daily` indica la declaración. No combinar las fuentes: un total diario reemplaza el anterior y no se suma a otro contador. La aplicación conserva una fuente automática existente y no mezcla totales manuales o históricos. Las fuentes se declaran desde el cliente, no prueban autenticidad; EPS aplica su propio proceso de verificación. El reloj servidor determina el día permitido; Android incluye la fecha persistida en el contador, comparada con la fecha Argentina, para no asignar un total anterior a otro día. El navegador estima movimiento en primer plano; Android requiere una versión compatible y prueba física; Apple Health y Health Connect no tienen integración validada. Los controles físicos se detallan abajo. No publicar imágenes corporales ni usar medidas como evidencia automática.

## Dependencias y siguientes pruebas

Comercial: sandbox con credencial de prueba ya configurada; mantener cobros reales y autoenrollment desactivados. Work 1 gestiona firma webhook y orden sandbox, sin reutilizar identidades productivas. Infraestructura entrega acceso verificado y autorización de inscripción; ninguna transacción comercial ha sido ejecutada por este Work.

EPS: puede desarrollar con fixtures sintéticos y el contrato anterior; esperar a persistencia real, definición de modalidad por sesión y origen/validación de actividad antes de conectar. No consumir las claves legacy como récords.

### Objetivo actual y control inicial

`GET/POST /v1/reto90/current-goal` conserva el objetivo actual en `editions/ELESFIT_90/participants/{uid}/privateProfile/current-goal-v1`, fuera del progreso genérico. `GET` devuelve `{ok:true,goal,revision}`; `goal:null` indica que nunca se guardó, `goal:""` indica ausencia explícita de objetivo. `POST` recibe `{goal,revision,shareConsent:true}` y devuelve el mismo contrato. Valores: `muscle`, `fat-loss`, `recomposition`, `fitness` o cadena vacía. Requiere cuenta activa e inscripción aprobada; lectura en prelanzamiento, activo y terminado, escritura en prelanzamiento y activo; autorización revisada antes de la escritura. No modifica `initial-control-v1` ni fotos. Guardar el mismo objetivo con revisión vigente no crea escritura adicional. Flag `BASELINE_SYNC_ENABLED` y proyecto de staging obligatorios. No hay historial de cambios ni evento EPS emitido todavía. El cliente solicita consentimiento explícito, recupera la revisión antes de editar una copia existente y conserva la copia local ante conflicto.

### Controles físicos históricos

Cada hito (`1`, `30`, `60`, `90`) tiene un documento independiente `editions/ELESFIT_90/participants/{uid}/privateAssessments/day-NN`. El calendario de apertura conserva la implementación del mapa: semanas 1, 5, 9 y 13 (días efectivos 1, 29, 57, 85); el rótulo es un hito de referencia, no una afirmación de fecha exacta. Cada documento almacena `schemaVersion`, `day`, `groupId`, `shareConsent`, `payload`, `updatedAt`. El POST requiere `{data:{modality,metrics},revision,shareConsent:true}` y GET/POST devuelven `{ok:true,data,revision}`. `data:null` indica registro ausente. Ventana activa para escribir y lectura posterior autorizada; el servidor revalida permisos antes de escribir. El control inicial de prelanzamiento conserva su propia entidad; no se modifica al respaldar el día 1.

`metrics` admite `peso` kg, `cin` y `cad` cm, `flex` y `sent` repeticiones, `pla` segundos, `gob` repeticiones y `gkg` kg (últimos dos solo gimnasio). Strings decimales normalizados; cada medida presente tiene unidades bien definidas, las pruebas de repeticiones/segundos son enteras. Campo ausente es desconocido y un cero en prueba es un valor explícito. Los rangos de formato son límites técnicos de saneamiento, no objetivos de rendimiento ni criterios médicos. Se admite control parcial; no se calcula si está completo, no se certifican valores ni se generan puntos. Las fotos no viajan con este contrato. Los cambios de modalidad no se fusionan automáticamente en el cliente; valor registrado y revisión deben conservarse. EPS interpreta calidad y comparabilidad a partir de su propia política, no de los límites técnicos. El mapa recupera un hito sin modificar fotos ni otros controles. La corrección versionada reemplaza el estado actual de ese hito; todavía no hay historial inmutable de todas las correcciones.

### Integración staging real · 2 de diciembre de 2026

Revisión publicada `fde468f620c5534f6c08f8f5d4e83c485b3b2ca2`. CI completa `46841876333` (backend, frontend, emulador Firestore y navegador sintético), después de corregir la comprobación de disponibilidad del contador nativo. Worker actualizado mediante contenido únicamente; 29 módulos comprobados por SHA-256, los 22 no afectados conservados. Despliegue código `2cb1cde9-3b1d-4e1c-b82c-34f823d3a96f`; configuración semanal habilitada en despliegue `f1677882-8b15-4b3b-a7a8-e9f859fbedf7`, cuatro secretos y seis limitadores conservados. Frontend staging publicado por ejecución `46842521761` en `Reto90-staging`; cinco archivos servidos en la ruta pública coinciden con el paquete local. Producción no modificada. Pagos, autoinscripción y fotos remotas continúan desactivados. No se cambiaron fechas ni se realizaron órdenes.

QA ficticia: objetivo actual leído, creado, actualizado y leído de nuevo con revisión idéntica a la almacenada. Objetivo inicial actualizado y recuperado de forma separada; objetivo actual anterior conservado. Estado de acceso sigue en prelanzamiento y evaluación día 1 y respaldo semana 1 devuelven 403 como corresponde. No confundir disponibilidad de código, pruebas sintéticas y escrituras reales. Work 1 dispone del backend staging y su infraestructura comercial intacta; Work 3 dispone de contratos, pero las actividades del grupo activo todavía no tienen evidencia real.

Pendientes: escritura y recuperación de controles históricos, entrenamientos y actividad diaria con escenario activo aislado sin modificar calendario compartido; E2E autenticado en navegador real; verificación física Android; privacidad/retención. El avance general permanece 67% de preparación para lanzamiento (8/12 hitos). No repetir pruebas reales de registro, aprobación, suspensión y reactivación ya documentadas.
