# ELESFIT Awards — MONOLITO · RELIEVE

Paquete visual para W2 (aplicación) y W3 (EPS), edición febrero 2027. No incluye implementación, cambios de backend ni autorización de publicación.

## Contenido

Raíz de recursos en el repositorio: `mapa/assets/awards/monolito/`. Las referencias visuales completas permanecen en el paquete de diseño entregado al titular; no se incorporan mockups al build.

- `assets/1024/`: originales normalizados para celebraciones y pantallas grandes.
- `assets/256/`: perfil y tarjetas de logros.
- `assets/64/`: navegación y vistas compactas.
- `catalog.json`: identificadores visuales estables, etiquetas es-AR y familias.

Cada tamaño incluye 15 insignias ganadas (`earned`) y 15 bloqueadas (`locked`), PNG RGBA de fondo transparente. Los estados bloqueados se derivan del mismo archivo mediante desaturación para conservar exactamente el contorno. Las etiquetas se renderizan en la interfaz, no están horneadas en las insignias.

## Contrato visual sugerido

Resolver la ruta `assets/{size}/{id}-{state}.png` usando `catalog.json`. Los identificadores son de presentación: W2/W3 deben mapearlos a sus identificadores existentes de EPS, sin cambiar los criterios de elegibilidad ni persistencia. El estado de desbloqueo debe proceder de la lógica autorizada del reto, no de la selección local de una imagen. Mantener las distinciones provisional/oficial y los permisos actuales.

Usar `object-fit: contain`, sin estirar, sin aplicar fondos a los PNG. Etiquetas accesibles (por ejemplo, «Día 30, bloqueada») y texto visible para distinguir estados. Para celebraciones, priorizar una insignia grande, texto breve, logo original y fondo sutil difuminado. Los diseños de perfiles/celebraciones muestran ejemplos ficticios; no añaden nuevos logros ni criterios. En particular, Fase 3 y dos semanas seguidas en los mockups son ejemplos de interfaz, no parte del catálogo aprobado de 15 piezas.

Paleta: #000000, #0B0B0C, #E6454D, #D4AF37, #F2F0EA. Dirección: Oswald Bold, Allura, Manrope. No modificar el logo EF original.

## Integración

Mapeo visual directo propuesto de reconocimientos existentes: `CHAMPION → champion`, `ELITE → elite`, `TOP_5 → top-05`, `TRANSFORMATION → transformation`, `DISCIPLINE → discipline`, `RESILIENCE → resilience`, `FINISHER → finisher`. `FINISHER_CANDIDATE` no equivale a FINISHER confirmado. No equiparar automáticamente los hitos EPS (`STARTER`, `CONSISTENCY_7`, `CONSISTENCY_30`, `EPS_*`) con días o fases de calendario; requieren contrato W2/W3. Compañero/a requiere criterio y autorización antes de emitirlo. No se conecta ninguna interfaz en esta entrega.

Incorporar en una rama independiente, revisar compatibilidad con PWA, Android e iOS y probar los dos temas con usuarios ficticios. No publicar ni habilitar premios oficiales sin aprobación. Este paquete no cambia la puntuación EPS, pagos, inscripciones o datos privados.
