# Pedido para Codex · Tarjetas, segunda versión · 29/12/2026

Seguí en `codex/tarjetas` (desde cf1ac58). Reemplaza al pedido de tarjetas anterior y al cambio sobre Flow. No se usa Flow.

## Qué quiere Leandro ahora
Adjunta tres referencias nuevas. Le gusta que el dibujo **es del mismo color que la tarjeta**, en capas translúcidas, grande, cortado por el borde inferior derecho, con una onda suave de fondo y a veces una pieza chica flotando. No copies sus objetos ni sus colores.

## Cómo se hace
- Dibujos en **SVG propio**, no imágenes. Formas simples y redondeadas, con volumen dado por degradados, una capa translúcida y un brillo fino. Sin caras, manos, texto ni logos.
- El color sale de la tarjeta: en oscuras y bordó, blanco y rojo translúcidos; en hueso, rosa y rosa pálido, bordó y rojo profundo translúcidos. Solo colores de la marca.
- Una sola familia: misma luz (arriba a la izquierda), mismo ángulo, mismo grosor.
- El dibujo nunca queda detrás de un texto, número, anillo o botón con contraste insuficiente. Sin animaciones permanentes. Funciona en tema claro y oscuro.
- `aria-hidden="true"` y sin recibir toques. Quitá los tres WebP que dejen de usarse.

## Qué dibujo va en cada tarjeta

| Pantalla | Tarjeta | Dibujo |
|---|---|---|
| Hoy | Te toca | Mancuerna |
| Hoy | Entrenos | Dos discos de pesas |
| Hoy | Pasos | Zapatilla |
| Hoy | Minutos de la semana | Cronómetro |
| Hoy | Comida | Plato con cubiertos |
| Todo | Nutrición | Bol |
| Todo | Atlas muscular | Torso de maniquí |
| Todo | Mi racha | Calendario con días marcados |
| Todo | Mis logros | Medalla |
| Todo | Mi perfil en la comunidad | Credencial con silueta |
| Todo | Canal de Leandro | Megáfono |
| Todo | Mi respaldo | Nube con flecha |
| Todo | Escribir a Leandro | Globos de mensaje |
| Todo | Mi cuenta | Controles deslizantes |
| Qué suma puntos | Entrenar, Moverte, Mejorar, Controlar | Pesa rusa, huellas, escalones, cinta métrica |

En las cuatro fichas de Hoy el anillo y el dato mandan: el dibujo va chico y muy suave. No cambies datos, textos, orden ni lo que hace cada tarjeta.

## Pasos
1. **Muestra:** Pasos, Nutrición, Mis logros y Te toca. Capturas a 390×844 y 360×640, oscuro y claro. Commit, push y **PARÁ**.
2. Con el OK de Leandro, el resto y todas las pruebas.

## Archivos
`mapa/index.html`, `mapa/legacy-app.js`, `mapa/ui/objetos.css`, `mapa/sw.js`. No edites `access.css`, `premium.css`, `rediseno.css` ni `social.css`.

## Reglas (valen para todo)
- No publiques en producción, no toques `main`, no fusiones PR, no despliegues a staging. Eso lo decide Leandro.
- No actives cobros ni reembolsos. Mercado Pago sigue apagado en staging.
- No subas claves, correos ni datos reales. Para probar, solo cuentas y datos ficticios.
- No borres ramas, stashes ni archivos que no creaste. No fuerces un push.
- Trabajá solo en tu rama y en los archivos de tu pedido. Si necesitás tocar otro, anotalo y avisá.
- Colores y letras de la marca. Sin emojis. Textos en español rioplatense, simples.
- No digas que algo está probado si no lo probaste. Lo que no puedas correr, decilo.

## Pruebas
`node --test mapa/tests/*.test.*` · `node --test native/tests/*.test.js` · `node --test backend/tests/*.test.*` · todas las `scripts/test-*-browser.mjs` · `node scripts/check-secret-boundary.mjs`

## Entrega
Commit, push de tu rama, una fila en `ESTADO.md` (rama `coordinacion/estado`) y un mensaje con: rama, SHA completo, qué hiciste, resultado de cada prueba, qué falta y capturas a 390×844 y 360×640. Después PARÁ y esperá.
