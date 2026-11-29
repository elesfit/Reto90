# Repositorio de progreso autenticado

Módulo: `data/progress-repository.js`

## Contrato

El repositorio conecta el progreso personal con Firestore sin aceptar UID, rol o edición desde datos editables del navegador.

- UID: exclusivamente `auth.currentUser.uid`.
- Edición: exclusivamente el resultado de autorización del Worker.
- Ruta: `editions/{editionId}/participants/{uid}/progress/{progressId}`.
- Escrituras: solo con autorización `read-write`.
- Historial: `read-only` permite lectura y bloquea cambios.
- Cada operación valida la sesión, el namespace y el identificador del documento.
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
