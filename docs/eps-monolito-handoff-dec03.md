# W3 — mapeo MONOLITO RELIEVE y EPS

Base candidata `7eaf741`, catálogo W0 PR #26. Esta rama incorpora proyección y renderer opt-in, no las imágenes ni la conexión HTTP; W0 coordina ambas ramas y W2 conecta la lectura privada. La estética y textos acordados por el titular se preservan.

## Contrato

`monolitoProjection({context,record,now,grants})` usa el snapshot privado canónico EPS y devuelve solo 15 IDs del catálogo y estado (`locked`, `pending`, `earned`). `assetState` es `locked` también durante revisión; nunca usa el arte ganador por mera candidatura. No añade puntos ni publica premios.

| Insignia | Criterio de presentación |
| --- | --- |
| Día 1/30/60/90 | Control y misión de evaluación verificados, día consolidado; pendiente hasta reconocimiento aprobado y vigente. |
| Semana 1/Fase 1/Fase 2 | Día consolidado 7/28/56, regla explícitamente aprobada y criterio confirmado; no inventar umbrales ni desbloquear por fecha. |
| FINISHER | Criterios existentes de finisher y reconocimiento final vigente. Sin exigir participación en ranking. |
| CHAMPION/ELITE/TOP 5/TRANSFORMATION/DISCIPLINE/RESILIENCE | Reconocimiento adjudicado en release vigente publicado, revisión final, consentimiento competitivo vigente. |
| Compañerismo | Reconocimiento comunitario adjudicado y consentimiento específico; no EPS ni ranking. |

Los eventos internos STARTER/CONSISTENCY/EPS_* conservan sus significados; no se mapean arbitrariamente al catálogo visual. No usar los diseños como prueba de puntos. El alcance actual se limita a E01/2027 (`ene27`); otras cohortes requieren configuración y recursos propios.

W2 debe autenticar las concesiones y su relación con el snapshot vigente, la regla, aprobación, consentimiento y release real. La función no verifica identidad por sí misma ni concede reconocimientos. La revocación o cambio de revisión deja la insignia sin estado ganado hasta reconciliación. Los campos internos no deben enviarse al navegador. El cliente solo recibe la proyección mínima.

`mapa/ui/eps-monolito-view.js` consume esa proyección, valida catálogo, versión y estados; `eps-monolito.css` es específica del componente. Se monta en un contenedor autorizado con los PNG transparentes de #26, rutas relativas y tamaño fijo; en fallo o cambio de sesión eliminar la proyección. No se modifica navegación, caché ni pantalla actual; W2 debe incorporar el CSS, recursos, carga y lifecycle al cutover. Validar navegador real, tema claro/oscuro y Android/PWA después de integrar #26. No publicar ni emitir certificados automáticamente.

Pruebas locales: 58/58 EPS, 218/218 suite backend, 2/2 renderer. Sin staging ni producción.

## Candidato combinado W0/W3

Rama `integration/monolito-eps-e01-dec03` combina PR #26 (`48f269a`) y PR #31 (`46013a5`) sobre `integration/reto90-launch-dec03` (`7eaf741`). No fusionar las tres PR de forma independiente sin verificar la historia. La denominación pública es `2027 / E01`, el identificador de contrato sigue siendo `2027-02`; el ID de Compañerismo no cambia (`companion`).

`mountMonolito(host,{state,projection,size})` queda disponible en `mapa/ui/eps-monolito-view.js` para el controlador de W2. El host debe estar dedicado a esta vista; la llamada reemplaza el contenido, elimina imágenes ante estado no activo y muestra disponibilidad sin datos ficticios. No inicia peticiones, no lee almacenamiento, no concede premios. W2 debe retirar inmediatamente la vista ante cambio de sesión y descartar respuestas tardías; la función de presentación no sustituye autorización en servidor. El catálogo, etiquetas, tres tamaños y dos estados de imagen se verifican contra los 15 IDs de la proyección. El estado `pending` mantiene la imagen bloqueada.

Pendiente W2: escritor y lectura autorizada de concesiones vigentes, relación con snapshot/revisión, consentimiento y liberación; conectar controlador real con CSS y host; staging y cuenta QA. Las ramas `feature/eps-canonical-store-dec03`, `feature/eps-admin-queue-dec03` y `feature/eps-source-invalidation-dec03` son dependencias en desarrollo, no se fusionan aquí. W3 debe confirmar reglas de Semana/Fases y Compañerismo; la visualización no define esos umbrales. No se cambia el cálculo EPS ni el ranking, no se publica ni se emiten certificados.

Validación del candidato: 184 pruebas EPS `.mjs`, frontend y laboratorio no navegador aprobadas; 218 pruebas backend `npm test` aprobadas en ejecución separada (402 total sin solapamiento). Incluye prueba de proyección EPS sintética a renderer, concordancia de catálogo y etiqueta, y reemplazo de vista en estados no activos. Prueba visual en navegador/staging pendiente (Chromium no disponible en el entorno anterior); sin pruebas reales de concesión, no se declara la característica operativa en producción.
