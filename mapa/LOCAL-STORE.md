# Almacenamiento local privado por participante y edición

Módulo: `data/local-store.js`

## Contrato

`createLocalStore({ uid, editionId })` crea un almacén aislado por identidad autenticada y edición. El llamador solo debe pasar:
- UID obtenido de `firebaseAuth.currentUser.uid`, nunca desde formulario, URL, localStorage o backup.
- ID de edición devuelto por una autorización válida del Worker.

El módulo:
- Usa un prefijo propio para localStorage: `elesfit:v2:{edition}:{uid}:`.
- Usa una base IndexedDB independiente por UID y edición.
- Guarda fotos como Blob en un object store `photos`.
- Rechaza componentes de namespace inválidos y claves arbitrarias.
- No lee, modifica ni elimina `elesfit-mapa-v1` ni `elesfit-fotos`.
- No realiza migración automática ni asocia datos históricos por nombre o ID local.

## Límites actuales

Este módulo todavía no está conectado a `index.html`, Firebase Auth ni al mapa. No constituye por sí solo un control de acceso: la autorización Worker y las reglas Firestore siguen siendo obligatorias. El navegador y el almacenamiento local son modificables por el usuario; nunca deben ser autoridad de permisos.

Las fotos guardadas en IndexedDB no están cifradas por este módulo. El aislamiento por base de datos evita mezclas accidentales entre sesiones, pero no protege contra un dispositivo comprometido ni sustituye el almacenamiento remoto privado.

## Migración

La migración deberá:
1. Exportar localStorage legado y cada Blob de `elesfit-fotos` a una copia verificable.
2. Presentar el contenido encontrado al participante ya autenticado.
3. Exigir confirmación explícita sobre qué respaldo corresponde a su cuenta y edición.
4. Validar esquema, límites, referencias y tipos.
5. Importar a una zona temporal y leer de vuelta para verificar.
6. Mantener intacto el origen hasta confirmar integridad; no inferir identidad a partir del nombre o grupo.

No habilitar el nuevo mapa hasta que el boot guard, sincronización remota, logout y pruebas de cambio de cuenta estén implementados.
