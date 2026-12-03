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
| Compañero/a | Reconocimiento comunitario adjudicado y consentimiento específico; no EPS ni ranking. |

Los eventos internos STARTER/CONSISTENCY/EPS_* conservan sus significados; no se mapean arbitrariamente al catálogo visual. No usar los diseños como prueba de puntos. El alcance actual se limita a E01/2027 (`ene27`); otras cohortes requieren configuración y recursos propios.

W2 debe autenticar las concesiones y su relación con el snapshot vigente, la regla, aprobación, consentimiento y release real. La función no verifica identidad por sí misma ni concede reconocimientos. La revocación o cambio de revisión deja la insignia sin estado ganado hasta reconciliación. Los campos internos no deben enviarse al navegador. El cliente solo recibe la proyección mínima.

`mapa/ui/eps-monolito-view.js` consume esa proyección, valida catálogo, versión y estados; `eps-monolito.css` es específica del componente. Se monta en un contenedor autorizado con los PNG transparentes de #26, rutas relativas y tamaño fijo; en fallo o cambio de sesión eliminar la proyección. No se modifica navegación, caché ni pantalla actual; W2 debe incorporar el CSS, recursos, carga y lifecycle al cutover. Validar navegador real, tema claro/oscuro y Android/PWA después de integrar #26. No publicar ni emitir certificados automáticamente.

Pruebas locales: 58/58 EPS, 218/218 suite backend, 2/2 renderer. Sin staging ni producción.
