# Sistema visual ELESFIT — base reversible

Fecha 1/12/2026. Continúa `auth-access-control` (PR #8 borrador). Los siete módulos del diseño conceptual están reconocidos en la hoja de ruta. No reemplaza las composiciones definitivas aún por aprobar ni modifica la landing comercial, mapa, datos, backend, permisos, ranking o contador nativo.

## Contrato de diseño

- `mapa/ui/tokens.css`: seis colores oficiales exactos (`#000000`, `#121212`, `#8C8C8C`, `#FFFFFF`, `#A13036`, `#E6454D`), Oswald para títulos, Teko para cifras, Poppins para navegación/texto. Variables semánticas de superficie, panel, texto, borde, acción, estados y foco; tonos auxiliares derivados para contraste, sin sustituir los colores de marca.
- `mapa/ui/components.css`: componentes con alcance `.ef-ui`: botones, campos, estados, métricas, superficies y contenedor editorial fotográfico (opt-in). Usa foco visible, tamaño mínimo táctil 44 px, textos legibles, reducción de movimiento y modo claro/oscuro explícito mediante `data-ef-theme`. Botones primarios usan rojo profundo con texto blanco, borde rojo principal para mantener contraste de texto.
- `mapa/ui/access.css`: extracción reversible de estilos de acceso/prelanzamiento/panel. Se conservan composición, navegación, IDs y comportamiento. Acceso mantiene tema oscuro deliberadamente; tema claro preparado, no cambia la preferencia del mapa. Se mantiene la regla de ocultar el mapa sin autorización inline para que la disponibilidad del CSS nunca condicione el control de acceso. Los permisos reales siguen en Worker y Firebase.
- `mapa/ui/platform-components.js`: catálogo estático de tarjetas, estado del reto derivado del backend, recetario informativo, futuras asesorías y tienda siempre bloqueadas. No crear rutas ficticias ni links de compra desde las tarjetas. Componentes nuevos deben ser opt-in y no tomar decisiones de autorización.
- Panel admin consume tokens y foco compartido; conserva herramientas y lógica actuales. El logo se toma de `assets/logo-elesfit.png` (original). No se redibuja ni se deforma.

## Fotografía y dirección editorial

Estética oscura, premium, deportiva, fotografía de campaña con sello propio ELESFIT. Activos existentes para evaluar cuando se entreguen las composiciones: `assets/leandro-training.webp`, `assets/leandro-deadlift.webp`, `assets/leandro-portrait-editorial.webp`, `assets/v/gimnasio-rojo.webp`, `assets/v/libro-recetas.webp`. No se incorporan imágenes nuevas, no se cambia el fondo definitivo, no se crean hero animados ni se fijan recortes; el componente `.ef-editorial` ya permite superponer texto con degradado negro y mantener el logo real. Revisar derechos, encuadre móvil y contraste sobre cada foto antes de su aprobación. Las imágenes conceptuales del usuario orientan, no sustituyen los activos originales.

## Verificación y migración

Los test unitarios validan tokens, estados cerrados y contraste de pares de texto. El smoke navegador sintético comprueba ancho 320/360/430, temas, cuatro tarjetas, registro de control inicial y fotos, y desbloqueo del mapa. Los CSS son públicos y se cachean bajo la versión de shell; la API, tokens y datos privados no se incorporan a caché. La CI verifica cualquier cambio en `mapa/ui/**`. No hay rediseño definitivo, publicación ni nuevos recursos facturables. Próxima integración visual: cuando se entreguen pantallas finales, adaptar progresivamente cada módulo sobre estos componentes, ejecutar regresión y mantener las versiones previas hasta validación.

CI inicial del commit `15a332ec0ec3d746f1c2bb267f5a677ecd1bc406`: los unitarios y el emulador aprobaron; el smoke detectó una regla inline antigua que impedía aplicar el tema claro a las tarjetas. Se quitó solo el bloque visual duplicado, conservando el bloqueo de acceso y estilos del mapa. Se añadió regresión estática y debe confirmarse CI posterior; no se presenta como validado antes de esa confirmación.
