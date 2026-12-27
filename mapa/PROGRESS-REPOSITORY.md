# Repositorio de progreso autenticado

Módulo: `data/progress-repository.js`

## Contrato

El repositorio conecta el progreso personal con Firestore sin aceptar UID, rol o edición desde datos editables del navegador.

- UID: exclusivamente `auth.currentUser.uid`, fijado en la creación del repositorio. Un cambio de cuenta invalida las operaciones y una lectura asíncrona no devuelve información si la sesión cambió mientras estaba en curso.
- Edición: exclusivamente el resultado de autorización del Worker.
- Ruta: `editions/{editionId}/participants/{uid}/progress/{progressId}`.
- Escrituras: solo con autorización `read-write`.
- Historial: `read-only` permite lectura y bloquea cambios.
- Cada operación valida la sesión, el namespace y el identificador del documento.
- El documento reservado `initial-control-v1` no se consulta ni altera mediante este repositorio; el control sensible se gestiona exclusivamente a través del Worker.
- Se permite un conjunto cerrado de campos y se limita el tamaño de notas y del registro.
- La marca `updatedAt` la genera Firestore mediante `serverTimestamp()`.

## Seguridad

Este repositorio no sustituye Firestore Security Rules. Las reglas deben verificar en servidor:
- identidad autenticada y correo verificado;
- cuenta activa;
- inscripción aprobada;
- edición activa y dentro de su ventana temporal para escritura;
- lectura histórica solo en ediciones finalizadas.

El cliente nunca puede cambiar su estado de cuenta, inscripción, rol o UID mediante este módulo. Los permisos efectivos son los de las reglas publicadas, no los de la interfaz.

## Límites de integración

Todavía no está importado por `index.html` y las reglas de producción continúan en denegación total. No se desplegó ninguna regla ni se habilitó acceso remoto. Antes de integrarlo deben resolverse la sincronización de los formatos reales del mapa, el tratamiento de conflictos offline, las copias de seguridad y la migración validada de datos locales.

### Preparación de sincronización semanal

`data/weekly-progress-sync.js` proyecta exclusivamente sesiones, hábitos, pasos autodeclarados, check-in y cargas/series del mapa autenticado actual a documentos `week-01`…`week-13` dentro de la jerarquía existente. Excluye identidad local, medidas, notas, peso, fotos, marcadores multimedia y colas. No sustituye el control inicial, los backups completos ni los datos de ranking. Valida las rutinas reales y rechaza actividad en día 91. Una proyección inválida requiere revisión, no se trunca ni se corrige automáticamente.

El planificador puro compara estado local, remoto y último estado confirmado: propone crear solo si no existe el remoto, recuperar cuando no exista local, subir cambios si el remoto coincide con la base o recuperar los remotos si el local coincide con la base. Divergencia simultánea, semana incompatible o ausencia posterior a una sincronización requieren conflicto explícito. No propone borrado.

### Integración semanal de staging (desactivada por defecto)

`GET/POST /v1/reto90/weekly-progress?week=1..13` reutiliza el `EDITION_LIMITER`, ID Firebase, inscripción, cohorte y hora del servidor. Solo `ELESFIT_ENVIRONMENT=staging` + `WEEKLY_SYNC_ENABLED=true` permite almacenamiento. El Worker persiste versión de esquema, cohorte, JSON validado y timestamp en el documento existente previsto `.../progress/week-01`…`week-13`. La revisión es la `updateTime` de Firestore; creación condicional y actualización con precondición atómica, revalidación de autorización antes del commit y lectura de confirmación. No se expone un ID de usuario editable. Firestore Rules bloquea lectura/escritura directa de esos documentos, incluso para admins. El backup no es fuente de ranking. Los cambios de autorización entre revalidación y commit aún requieren validación de concurrencia real antes de producción.

En «Más» de la app de staging aparece una tarjeta de comparación semanal explícita. Conserva una base confirmada por UID/proyecto/edición/cohorte; detecta cambios durante la petición y bloquea tras cambio de cuenta. Recuperar exige confirmación; no toca datos privados, otras semanas ni fotografías. Si el remoto cambia, no sobrescribe ni borra; informa conflicto. En producción la tarjeta se mantiene oculta y el cliente rechaza la API de producción. El respaldo anterior se conserva. No hay sincronización automática ni publicación real. El backend importa módulos de validación desde `mapa/data`; empaquetar el Worker desde la raíz del repo con dependencias, no copiar únicamente el archivo de entrada.
