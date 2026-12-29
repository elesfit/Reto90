# Pedido para Codex · Tarjetas con volumen · 29/12/2026

Rama `codex/tarjetas`, desde `codex/rafi` (ffb37b1). Dos pasos: **primero una muestra, después PARÁ** y esperá el OK de Leandro.

## Qué quiere Leandro
Las tarjetas de la app se ven planas. Adjunta dos referencias:
- **Imagen 1 (tarjetas de deportes):** lo que le gustó es un objeto 3D simple y mate por tarjeta, relacionado con el tema, grande y cortado por el borde.
- **Imagen 2 (vidrio con luz):** borde fino iluminado y luz suave que entra por una esquina.

Son referencia de técnica. No copies sus objetos, composición ni colores: nada de azul, verde ni violeta.

## Estilo de los objetos
- Una sola familia: misma luz (arriba a la izquierda), mismo material mate, mismo ángulo, formas redondeadas y pocos detalles. Sin texto, logos, marcas, caras ni manos.
- Tarjetas oscuras y bordó: objeto en hueso `#F3E9DD` con sombras grises y, como mucho, un detalle rojo `#E6454D`.
- Tarjetas claras (hueso, rosa, rosa pálido): objeto en bordó `#7d1a23` o rojo profundo `#A13036`, para que se distinga.
- Fondo transparente. La sombra es parte del objeto: suave y corta.
- Creación propia. No bajes modelos ni imágenes de internet. Rafi, las reacciones y las insignias no se tocan ni se usan acá.

## Qué objeto va en cada tarjeta

| Dónde | Tarjeta | Objeto |
|---|---|---|
| Hoy | Te toca | Mancuerna |
| Todo | Nutrición | Bol con cubiertos |
| Todo | Atlas muscular | Torso de maniquí con los músculos marcados |
| Todo | Mi racha | Calendario de escritorio con días marcados |
| Todo | Mis logros | Medalla con cinta |
| Todo | Mi perfil en la comunidad | Credencial con silueta |
| Todo | Canal de Leandro | Megáfono |
| Todo | Mi respaldo | Nube con flecha |
| Todo | Escribir a Leandro | Globo de mensaje |
| Reto · Qué suma puntos | Entrenar | Pesa rusa |
| Reto · Qué suma puntos | Moverte | Zapatilla |
| Reto · Qué suma puntos | Mejorar | Escalones que suben |
| Reto · Qué suma puntos | Controlar | Cinta métrica |

**Sin objeto:** Mi cuenta, las cuatro fichas de datos de Hoy, los accesos redondos, el podio, los niveles, Ajustes, los formularios y las tarjetas de la comunidad. Ahí manda el dato: si todo tiene dibujo, nada se destaca.

## Cómo va en la tarjeta
- En Todo, el objeto reemplaza al ícono chico. Va arriba a la derecha, ocupa cerca de la mitad del ancho y sale un poco por el borde. El nombre queda abajo a la izquierda.
- El objeto nunca toca ni queda detrás del texto o de un botón. Si no entra a 360 px, achicá el objeto, no la letra.
- Mismos tamaños de tarjeta, colores, textos y orden que ahora. En «Qué suma puntos» podés sumar hasta 40 px de alto.
- **Volumen de la tarjeta:** degradado muy leve del mismo color y borde de luz de 1 px arriba. Nada de sombras grises grandes.
- **Luz de la imagen 2:** solo en «Te toca», en rojo `#FF303B`, suave, en una esquina. Una sola tarjeta en toda la app.
- **Movimiento:** al tocar, el objeto se corre 3 o 4 px y vuelve. Sin animaciones permanentes. Con movimiento reducido, quieto.
- Que funcione en tema claro y oscuro.
- Cada objeto es decorativo: `alt=""`, y no recibe toques.

## Peso
WebP con transparencia, a 3x del tamaño en que se ve. Hasta 25 KB cada uno y 250 KB en total. Sin librerías 3D, video ni canvas. Reservá el espacio para que nada salte al cargar; si una imagen falla, la tarjeta se entiende igual. Van en `mapa/ui/objetos/` y en la lista de archivos guardados de `mapa/sw.js`.

## Paso 1: la muestra (hacé solo esto y pará)
1. Tres objetos terminados: mancuerna, bol con cubiertos y medalla. Así se ve el estilo sobre bordó, hueso y rosa.
2. Las tres tarjetas en la app, en local: «Te toca», «Nutrición» y «Mis logros».
3. Capturas de antes y después, a 390×844 y 360×640, en tema oscuro y claro.
4. Commit y push de la rama. No hagas los otros diez.

## Paso 2: el resto (solo con el OK de Leandro)
Los diez objetos que faltan, con el estilo aprobado, y las pruebas completas.

## Archivos
`mapa/index.html` (`#go-week` y `.todo`), `puntosCard` en `mapa/legacy-app.js`, y un archivo de estilos nuevo `mapa/ui/objetos.css`. No edites `access.css`, `premium.css`, `rediseno.css` ni `social.css`: los está tocando Antigravity en `antigravity/botones`.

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
