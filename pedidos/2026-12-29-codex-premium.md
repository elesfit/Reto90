# Pedido para Codex: dirección visual premium, sobre la rama final

**Fecha:** 29/12/2026
**Base:** `codex/app-final` ee469ee (ya en staging) y la prueba de inicio `claude/w1-app-final-review` 270f39b
**Estado:** pedido de dirección. No se implementa nada hasta que Leandro apruebe las decisiones del punto 6.

## 1. Objetivo

Que la app se vea más premium, sofisticada y elegante, sin cambiar la marca. El premium sale de sacar elementos, no de sumar efectos.

## 2. Qué tomar de las referencias (técnica, no copia)

- **Barra inferior recortada con burbuja flotante** (referencia rosa). Es la base de la barra actual. Ajustar solo proporciones y alineación.
- **Un solo acento por pantalla** (referencia Zyorex). El rojo marca va en el dato o la acción importante de cada pantalla, no en todas las tarjetas.
- **Tipografía grande y aire** (referencia Zyorex). Títulos más grandes, más margen entre bloques, menos bordes.
- **Tarjetas de vidrio oscuro con un número protagonista** (referencia Monity). Solo la estructura: nada de azul ni de gráficos de colores que no son de marca.

## 3. Reglas de marca (no negociables)

- **Paleta:** negro `#000` / `#121212`, gris `#8C8C8C`, blanco, rojo `#E6454D`, rojo profundo `#A13036`, `#FF303B`, bordó `#7d1a23` / `#4d0f16` / `#26070b`, hueso `#F3E9DD`, rosa `#FF9C9C`, rosa pálido `#FFD6CF`.
- **Prohibido en la interfaz:** azul, verde, amarillo y naranja. El verde de los tildes de Controles (mockup) se reemplaza por blanco o rojo. El verde solo queda en las reacciones si hiciera falta, y hoy no hace falta.
- **Tipografía:** Oswald para títulos, Teko para números, Poppins para el cuerpo. No se cambian fuentes.
- **Reacciones fijas:** Fuerza, Cometa, Aplauso, Crack, Abrazo, Risa. No se usan Chispa, Energía, Disciplina, 100% ni Corona de los mockups.
- **Rafi** es la mascota definitiva (racha, arranque de la app, guía y otros momentos). Ningún mockup la reemplaza.
- **Sin emojis** en la interfaz.
- **Efectos:** como máximo un brillo o halo por pantalla. Nada de halos rojos en todas las tarjetas.

## 4. Textos y datos

- **Fechas del reto:** el reto empieza el 1 de febrero de 2027 y termina el 1 de mayo de 2027. Las semanas, el control de día 30/60/90 y los textos de fase se calculan desde esa fecha. No se usan "28 dic", "21 dic", "15 mar" ni "29 de marzo".
- **Sin texto interno ni nombres reales.** Frases como "Cuando Leandro termina de revisar los registros" no pueden llegar a la app. Tampoco nombres como "Hola, Leo". Se usa el nombre de la persona que entra, o un texto neutro.
- **Sin palabras de marketing.** Títulos cortos y directos.

## 5. Qué NO hacer ahora

- No adoptar los avatares 3D de cuerpo completo de los mockups. Están pendientes de decisión (punto 6).
- No adoptar las insignias 3D renderizadas. Hay 28 insignias en la app y el mockup muestra 24. Hay que decidir cuál es la cifra y el estilo antes de rehacerlas.
- No cambiar la lógica de datos, ni el flujo de cuenta, ni la sección «Cambios RETO ELESFIT 90».

## 6. Decisiones que necesita Leandro antes de implementar

1. **Personaje:** ¿avatar 3D de cuerpo completo, figura abstracta, o solo Rafi? El cuerpo completo cambia mucho la app y hay que pensar en cómo se ve en la comunidad.
2. **Insignias:** ¿24 o 28? ¿Se redibujan con el estilo nuevo o se mantienen?
3. **Dirección de la barra inferior:** ¿la burbuja con icono de rojo o un botón más discreto?

## 7. Cómo se valida

- Capturas de Inicio, Entrenar, Reto, Comunidad, Progreso y Controles en 360x640 y 390x844.
- Pruebas: `node --test mapa/tests/*.test.*` en verde, `scripts/check-secret-boundary.mjs` sin hallazgos.
- Las pruebas de navegador de inicio, guía de Rafi, login y superposición deben seguir pasando. Hoy la de la guía de Rafi falla en los pasos de bienvenida y ya está anotada en ESTADO; no se cierra con este pedido.
- Se entrega a staging solo con el OK de Leandro. Producción no.

## 8. Entrega

- Rama `claude/premium-direccion` (o la que decida Codex), sin tocar `main`.
- Un mensaje en ESTADO con el commit, las capturas y lo que quedó pendiente de las decisiones del punto 6.
