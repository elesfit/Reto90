# Esquema observado del mapa legacy

Auditoría estática de `mapa/index.html` en `auth-access-control`. Este documento describe el formato realmente leído/escrito por el script actual; no es una autorización para importar automáticamente datos de participantes.

## Raíz de `elesfit-mapa-v1`

El estado `S` se serializa completo en localStorage:

| Campo | Tipo observado | Uso |
|---|---|---|
| `v` | número | versión local, inicial 1 |
| `name` | string | nombre visible del participante |
| `lugar` | string | `gym` o `casa` |
| `grupo` | string | grupo local, actualmente `ene27` o `abr27` |
| `w` | objeto por semana | sesiones, hábitos, pasos, peso y notas |
| `L` | objeto | cargas por clave compuesta `rutina|ejercicio|semana` |
| `shop` | objeto | selección de artículos de compras |
| `bk` | número | timestamp del último respaldo |
| `c` | objeto por control | medidas y pruebas |
| `f` | objeto por control | marcadores de fotos por pose |
| `q` | array | cola de fotos pendientes de envío |
| `up` | objeto | timestamp de fotos enviadas |
| `id` | string aleatorio local | identificador legacy no verificable |
| `share` | número | consentimiento local de envío automático |
| `sc` | objeto | marcadores de fotos semanales |

El script agrega `c`, `f`, `q`, `up` e `id` si faltan. El estado se guarda sin esquema estricto y puede contener propiedades de versiones anteriores.

## Semana `w[n]`

La función `W(n)` crea los siguientes valores iniciales:

- `s`: array de cuatro indicadores de sesión.
- `h`: array de siete indicadores de hábito.
- `ci`: indicador de check-in enviado.
- `ct`: indicador de control.
- `nt`: notas semanales.
- `p`: array de siete valores de pasos.
- `pw`: peso semanal (se agrega al editarlo).

Los índices representan días de la semana; las rutinas y la cantidad de sesiones pueden variar por semana. No asumir que todos los valores antiguos son booleanos o números limpios.

## Cargas y controles

- `L`: claves `rutina|índice de ejercicio|semana`; valores de texto introducidos por el usuario.
- `c[n]`: medidas y pruebas como `peso`, `cin`, `cad`, `flex`, `sent`, `pla`, `gob`, `gkg`. Se guardan como strings desde inputs.
- `f[n]`: marcadores de existencia de fotos de control con claves `fr`, `pe`, `es`.
- `sc`: marcadores de fotos de pasos por semana, con clave `sc-n`.
- `shop`: mapa de artículos a valores de selección.

## Fotografías: almacenamiento separado

Los blobs no están dentro de `S`. Se guardan en IndexedDB `elesfit-fotos`, object store `f`, con claves como:

- `c1-fr`, `c1-pe`, `c1-es` para fotos de control.
- `sc-1` para captura semanal de pasos.

El respaldo por URL serializa `S`, pero no incluye los blobs de IndexedDB. Por eso restaurar un link no recupera las fotografías. Los marcadores `S.f`/`S.sc` pueden existir aunque el blob no esté disponible; la migración debe verificar cada blob real.

## Riesgos de interpretación y reglas de migración

1. `S.id`, nombre y grupo son valores controlados por el navegador: nunca prueban identidad, propiedad o pago.
2. El grupo legacy no equivale a una edición autorizada. La edición de destino debe provenir de un registro administrativo verificado; no deducirse solo del texto del grupo.
3. Los campos numéricos de medidas/cargas pueden ser strings y deben normalizarse sin pérdida ni redondeos silenciosos.
4. El estado puede contener claves inesperadas; un importador debe validar contra allowlist, limitar tamaño y reportar cada elemento omitido.
5. Los blobs de IndexedDB deben exportarse por separado, comprobar tipo, tamaño y decodificación, y asociarse a una cuenta verificada por un proceso administrativo. Nunca subirlos al backend Apps Script antiguo.
6. Los links de respaldo contienen progreso personal en el fragmento URL; tratarlos como datos privados compartibles, no como prueba de identidad.
7. No borrar ni sobrescribir `elesfit-mapa-v1` ni `elesfit-fotos` durante una importación. La importación debe ser explícita, idempotente, con preview y registro de integridad.
8. No ejecutar migración automática en el arranque: un error de correspondencia podría mezclar datos de participantes o ediciones.

## Estado

Solo se documentó el esquema observado. No se creó importador, no se leyó el localStorage real de participantes, no se migraron datos y no se modificó el HTML publicado.
