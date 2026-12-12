# ELESFIT 90 — plan de migración del progreso legacy

Este plan complementa `docs/esquema-legacy-mapa.md`. Está basado en la estructura y las funciones observadas en `mapa/index.html`. No ejecuta migraciones ni accede al navegador de participantes.

## 1. Identidad y destino

No se puede asociar un estado legacy a una cuenta solo por `S.id`, `S.name`, `S.grupo`, el contenido de un respaldo o el nombre de un archivo. Esos datos son editables por el cliente.

La asociación requiere un paso administrativo externo:
- identificar a la persona mediante un canal ya verificado por el entrenador;
- confirmar la edición a la que pertenece;
- comprobar que la cuenta Firebase destino fue creada y que su email está verificado;
- mantener la inscripción pendiente hasta que el entrenador apruebe el pago;
- registrar la procedencia de la importación sin almacenar contraseñas ni tokens.

Nunca inferir aprobación a partir del grupo local `ene27` o `abr27`.

## 2. Mapeo propuesto (sin pérdida)

El estado remoto se debe separar en documentos de progreso por semana y documentos de control. El modelo actual del repositorio de progreso es todavía demasiado estrecho para absorber todos los campos legacy: antes de implementar escrituras debe ampliarse con un esquema versionado y allowlist explícita.

| Legacy | Destino propuesto | Conversión |
|---|---|---|
| `S.w[n].s` | semana `week-n`, `sessions` | conservar array y orden; normalizar indicadores solo después de validar valores |
| `S.w[n].h` | semana `week-n`, `habits` | conservar los siete días y sus valores originales |
| `S.w[n].p` | semana `week-n`, `steps` | conservar siete entradas; no recalcular ni redondear |
| `S.w[n].ci` | semana `week-n`, `checkInSent` | preservar como dato histórico, no enviar WhatsApp durante la importación |
| `S.w[n].ct` | semana `week-n`, `controlFlag` | preservar para auditoría, no usar como evidencia de control completo |
| `S.w[n].nt` | semana `week-n`, `notes` | string con límite explícito; si excede, reportar sin truncar silenciosamente |
| `S.w[n].pw` | semana `week-n`, `weight` | preservar string/valor original y normalizar en una propiedad aparte |
| `S.L` | semana correspondiente, `loads` | parsear clave `rutina|ejercicio|semana`; conservar rutina, índice, semana y texto de carga |
| `S.c[n]` | control `control-n`, `measurements` | conservar claves y strings originales; valores numéricos normalizados por separado |
| `S.f[n]` | control `control-n`, `photoMarkers` | marcador informativo; solo se confirma foto si existe blob legible |
| `S.sc` | semana, `photoMarkers.steps` | marcador informativo; validar blob real `sc-n` |
| `S.shop` | perfil de edición, `shoppingSelections` | conservar selección; validar claves contra catálogo conocido y guardar desconocidas en informe |
| `S.name`, `S.lugar` | perfil, `displayName`, `trainingLocation` | datos de perfil editables, no autoridad de identidad |
| `S.grupo` | metadato `legacyGroup` | guardar solo como procedencia; no asigna edición |
| `S.bk`, `S.v` | metadatos de importación | guardar versión/timestamp originales, nunca como permiso |
| `S.q`, `S.up`, `S.share` | no migrar como estado activo | son cola/consentimiento del mecanismo de subida antiguo; descartar cola operativa y no reutilizar credenciales |
| `S.id` | metadato de procedencia no confiable | conservar opcionalmente como `legacyRecordId`; no usar como UID ni clave de acceso |

Los IDs de documentos destino deben ser estables e idempotentes, por ejemplo `week-01` a `week-13` y `control-01`, `control-05`, `control-09`, `control-13`. La edición y UID se obtienen del contexto autenticado y de la aprobación administrativa, nunca del JSON legacy.

## 3. Fotografías

La migración de fotos es un flujo separado:
- abrir la base legacy `elesfit-fotos`, object store `f`, en modo solo lectura;
- listar claves esperadas de controles (`c1-fr`, `c1-pe`, `c1-es`, etc.) y semanas (`sc-1` a `sc-13`);
- leer cada Blob y verificar tamaño, MIME real, decodificación de imagen y dimensiones;
- crear un manifiesto con clave original, tamaño, MIME detectado y hash SHA-256;
- asociar la foto a UID/edición solo después de validar la identidad por fuera del navegador;
- mantener las claves legacy y blobs originales intactos hasta verificar la copia remota y su recuperación.

Los marcadores `S.f` y `S.sc` nunca bastan para declarar una foto migrada. Una ausencia de blob debe aparecer como incidencia, no como imagen vacía. El antiguo Apps Script no se reutiliza: su clave compartida está expuesta en el HTML y no valida identidad.

No se eligió proveedor de almacenamiento de fotos ni se inició servicio nuevo. Firebase Storage/R2 implicaría configuración y posiblemente facturación, por lo que requiere autorización previa.

## 4. Importación segura por etapas

1. Exportación local explícita del estado y blobs, sin borrarlos.
2. Preview sin escritura: versión, conteos, claves desconocidas, campos inválidos, tamaño, duplicados, controles incompletos y fotos ausentes.
3. Validación humana de la identidad y edición destino.
4. Simulación de conversión en entorno de pruebas con cuentas ficticias.
5. Escritura idempotente bajo UID autenticado, solo después de autorización de edición.
6. Lectura de vuelta y comparación de conteos/hash.
7. Revisión manual de incidencias.
8. Recién tras confirmación, ofrecer conservar o eliminar los datos locales antiguos; nunca borrarlos automáticamente.

## 5. Reglas de no pérdida

- No reemplazar un documento destino existente durante importación; conflicto requiere reconciliación explícita.
- No sobrescribir progreso remoto más reciente con un respaldo viejo.
- No truncar notas, cargas ni medidas sin reportarlo.
- No convertir `"0"`, `0`, `false`, `""` y `null` en un único valor.
- No enviar mensajes, correos, fotos ni check-ins como efecto secundario de importar.
- Registrar resumen de origen/destino, conteos, hashes y errores sin registrar fotos, emails ni credenciales.
- Mantener el estado legacy como fuente intacta hasta una verificación final del participante/entrenador.

## 6. Bloqueos para implementar

- Falta un flujo de administración autenticado para asociar UID y aprobar inscripciones.
- Falta decidir y autorizar el almacenamiento remoto de imágenes.
- El esquema Firestore de progreso debe versionarse y ampliarse para controles, medidas, compras y campos históricos.
- El boot protegido todavía no está integrado con el HTML; el mapa actual arranca y puede ejecutar la cola Apps Script sin autenticar.
- El service worker puede entregar el shell HTML sin conexión; tras integrar auth, el arranque debe bloquear el mapa si no puede renovar/verificar autorización con el Worker.

Hasta resolver estos bloqueos, no conectar una importación automática ni desplegar cambios.


## 7. Inspector local de solo lectura (implementado)

Se añadió `mapa/data/legacy-inspector.js`. Recibe un objeto de estado ya exportado y produce un preview acotado: tamaño, cantidad de semanas/controles/cargas/marcadores de fotos y lista de incidencias por claves desconocidas o estructuras inválidas. Limita la inspección a 512 KiB. Declara explícitamente `identityTrusted: false`, `editionTrusted: false` y `writesPerformed: false`. No lee localStorage/IndexedDB, no abre archivos, no sube datos y no migra nada.

Las pruebas cubren un estado válido, estructuras malformadas, claves desconocidas, no mutación de entrada, entrada circular y límite de tamaño. El siguiente paso sería construir una pantalla de preview/importación explícita alrededor de este inspector, manteniendo identidad y edición como decisiones administrativas separadas.


## 8. Inspector de fotografías (implementado, sin importación)

Se añadió `mapa/data/legacy-photo-inspector.js`. Recibe entradas Blob previamente exportadas desde el object store legacy abierto en modo readonly y genera un manifiesto local: clave permitida, tamaño, MIME declarado y detectado, y huella SHA-256. Rechaza claves inesperadas/duplicadas, blobs ausentes, formatos no reconocidos y tamaños fuera de límite; acota cantidad y volumen total. No modifica IndexedDB, no sube archivos, no vincula UID/edición y no selecciona proveedor remoto.

La validación actual reconoce firmas JPEG, PNG y WebP. La decodificación completa de imagen y dimensiones quedan como verificación adicional pendiente antes de cualquier importación. Las pruebas usan blobs ficticios y no acceden a datos reales de participantes.


## 9. Lector explícito de IndexedDB (implementado, solo lectura)

Se añadió `mapa/data/legacy-photo-reader.js`. El lector exige que el navegador soporte `indexedDB.databases()` para comprobar que `elesfit-fotos` ya existe antes de abrirla; si no puede demostrarlo, falla cerrado y no intenta abrirla. No especifica versión, cancela cualquier evento de actualización, usa exclusivamente una transacción `readonly`, limita el listado a 65 claves para detectar excesos sobre el máximo de 64, recupera cada Blob y cierra la conexión.

La lectura solo ocurre cuando se invoca explícitamente `readEntries()`; no se conecta al arranque del mapa ni inspecciona automáticamente datos de participantes. La prueba usa un IndexedDB simulado y comprueba modo readonly, apertura sin versión, ausencia de apertura si la base no existe, límite de claves y cierre. En navegadores sin `databases()` la inspección no está disponible por diseño: se deberá usar una exportación explícita, no relajar la protección.
