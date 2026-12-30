# Pedido para Codex: presencia de marca ELESFIT en Inicio, barra y arranque

**Fecha:** 30/12/2026
**Base:** `codex/app-final` ee469ee (en staging) + `claude/w1-app-final-review` 270f39b.
**Insumo de badges:** `mapa/assets/awards/monolito/` en `claude/w1-personaje-racha` (64d2c3e).
**Estado:** la app actual gusta y no se rehace. Se toca solo lo listado acá. Nada va a producción.

## 0. Idea general

La app queda con más presencia. La marca principal es ELESFIT. El logo del Reto 90 aparece solo dentro de la sección del reto. Las certificaciones y placas quedan fuera de este pedido.

## 1. Inicio y marca

- La cabecera de la app y la pantalla de Inicio muestran el **logo ELESFIT** (la «EF» roja del video). No se usa "90 RETO ELESFIT 90" en la cabecera general.
- El **logo Reto 90** aparece únicamente dentro de la sección del reto (Reto, ficha semanal, mapa, ranking y logros).
- El isotipo se toma tal cual de `assets/logo-elesfit.png`. No se redibuja ni se deforma.
- **Presencia:** más peso visual en Inicio. Un título grande en Oswald con el día o el saludo, un solo elemento rojo protagonista y más aire entre bloques. Quitar etiquetas chicas que no aportan. No agregar efectos nuevos.

## 2. Arranque (animación de presentación)

La animación de presentación sigue el video de referencia `fa55c049-inicio.mp4` (390x844, 2,8 s):

1. Fondo rojo con la llama de Rafi, con ojos cerrados y luego guiño. Es la mascota definitiva.
2. Fondo negro con el logo ELESFIT en rojo, centrado.

Reemplaza la animación "Ráfaga → 90 EF" que estaba en el pedido anterior. El texto final es ELESFIT, no 90 EF. Si el video se incorpora como archivo, se lo deja en `mapa/assets/` con su nombre y se verifica que el arranque no se quede esperando el video si falla.

## 3. Barra inferior

- Se toma la forma de la captura rosa (barra recortada con burbuja flotante), pero en **negro y rojo**:
  - Barra: negro `#121212` con borde sutil. Iconos en blanco y gris `#8C8C8C`.
  - Burbuja activa: rojo `#E6454D` con icono blanco. Sin rosa ni degradé rosado.
- Mantener las cinco pestañas actuales.

## 4. Insignias de monolito (Awards E01)

Las insignias existen en el repo, pero no están conectadas a la app. El catálogo tiene 15 insignias (`catalog.json`, id `monolito-relieve`, edición 2027 / E01), cada una en versión `earned` y `locked`:

| id | Etiqueta |
|---|---|
| week-01 | Semana 1 |
| phase-01 / phase-02 | Fase 1 / Fase 2 |
| day-01, day-30, day-60, day-90 | Día 1, 30, 60, 90 |
| finisher | Finisher |
| champion | Champion |
| elite | Elite |
| top-05 | Top 5 |
| transformation | Transformation |
| discipline | Discipline |
| resilience | Resilience |
| companion | Compañerismo |

Notas:
- **No hay "Constancia" en el catálogo.** Hay que decidir si es una de las anteriores o se crea.
- Las imágenes están en `assets/1024`, `assets/256` y `assets/64`. La app usa 256 para perfil y tarjetas, y 64 para vistas compactas.
- El contrato del paquete dice que el estado desbloqueado sale de la lógica autorizada de EPS. **Esta etapa solo muestra la UI con datos ficticios.** El grant del backend (`EPS_MONOLITO_GRANTS_ENABLED`) queda apagado. No se habilita ni se publica ningún premio.
- La paleta del paquete incluye dorado `#D4AF37` y fuentes Allura y Manrope. **Ninguna forma parte de la marca de la app.** No se usan en la UI sin decisión de Leandro (ver punto 6).

## 5. Qué NO tocar

- Certificaciones, placa y diplomas: trabajo aparte, fuera de la app.
- Lógica de puntos, elegibilidad, pagos, inscripciones y borrado de cuenta.
- Sección «Cambios RETO ELESFIT 90» y flujo de consentimiento.
- Fuentes de la marca: Oswald para títulos, Teko para números, Poppins para el cuerpo.
- Reacciones fijas: Fuerza, Cometa, Aplauso, Crack, Abrazo, Risa.

## 6. Decisiones de Leandro antes de implementar la parte de insignias

1. ¿Qué insignias van en la app y en qué pantallas (perfil, Reto, celebración de hito)?
2. ¿"Constancia" es una insignia nueva o es una de las del catálogo con otro nombre?
3. ¿Se mantiene el dorado del paquete o se pasa a la paleta de marca (rojo, negro, hueso)?
4. ¿Las fuentes Allura y Manrope se reemplazan por Oswald y Poppins en las etiquetas?

Los puntos 1 a 3 (Inicio, animación y barra) no dependen de estas respuestas y pueden hacerse ya.

## 7. Criterios de aceptación

- Capturas de Inicio, la barra, la animación y una pantalla del reto en 360x640 y 390x844.
- Logo ELESFIT en cabecera y sin "Reto 90" fuera del reto. Verificable con una búsqueda en el código.
- `node --test mapa/tests/*.test.*` en verde. `node scripts/check-secret-boundary.mjs` sin hallazgos.
- Prueba de inicio (`scripts/test-inicio-pasos-browser.mjs`) en verde.
- Ninguna insignia de monolito se muestra como ganada en datos reales. Solo con datos ficticios.
- Se entrega a staging solo con el OK de Leandro. Producción no.

## 8. Entrega

- Rama `claude/presencia-elesfit`, sin tocar `main`.
- Mensaje en ESTADO con commit, capturas, y lo que quedó pendiente de las decisiones del punto 6.
