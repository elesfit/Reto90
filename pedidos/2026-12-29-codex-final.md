# Pedido final para Codex · 29/12/2026

Último pedido. Incluye todo lo pendiente. Leandro autoriza staging. Producción solo se toca con su OK explícito.

## Reglas
- Trabajá en `codex/app-final`, desde `antigravity/inicio-pasos` (8e6fcc7). Sumá: `antigravity/login-google` (38ce07c) y `claude/w1-login-texto` (2bdd02e).
- La página legal ya está en `main` (4da2a30). No la toques.
- No mergees PRs. No publiques en `main`. No actives cobros reales. No pongas secretos ni datos reales en el repositorio.
- Datos ficticios en staging hasta el 11/1. Pruebas con cuentas ficticias.
- Antes de desplegar, pedí OK a Leandro. Primero Worker, después web.

## Bloque 1 · Integrar lo que ya existe
1. `codex/rafi` (ffb37b1): Rafi partes 1 y 2, sonidos de entreno y racha.
2. `codex/tarjetas` (1cf824d): tarjetas con dibujos SVG. Pulir estos cinco puntos:
   - Pasos: zapatilla demasiado clara en tema claro.
   - Mis logros: medalla apagada en tema claro.
   - Te toca: el mango de la mancuerna queda muy cerca del título en 360 px.
   - Nutrición: el bol se corta a la derecha.
   - Hoy en 360 px: Minutos y Comida quedan tapadas por la barra inferior al llegar al final del scroll.
   - Después, integrar las tarjetas que faltan (Entrenos, Minutos, Comida, Canal, Respaldo, Escribir, Cuenta, Perfil, Racha, Atlas).
3. `antigravity/reacciones-guia` (a321c2f): texto de la pantalla 3 de la guía de Rafi.
4. `antigravity/botones` (ada10df): superposición de botones, ya revisada por Antigravity.
5. Animación de inicio: la Ráfaga que se transforma en el 90 EF, con la paleta original. Integrar lo que ya está hecho en la rama de Ráfaga.
6. Mascotas: Rafi definitivo para inicio, guía y momentos de la app. Las seis reacciones: Fuerza, Cometa, Aplauso, Crack, Abrazo, Risa. Rafi no es una reacción.

## Bloque 2 · Borrado de cuenta (nuevo)
- Botón «Borrar mi cuenta» en Ajustes, con confirmación de dos pasos.
- Al confirmar, borrar al instante:
  - la cuenta de acceso (`accounts:delete` ya existe en el Worker),
  - inscripción, avances, mediciones, notas y respaldos,
  - fotos de la app y de la comunidad, y las publicaciones, comentarios y reacciones,
  - el perfil de comunidad, las amistades, los bloqueos y las insignias,
  - los consentimientos de fotos para Instagram.
- **Excepción:** los registros de pago y factura que la ley obliga a conservar. Se guardan solo lo mínimo, sin nombre de usuario ni contacto. Esto es provisorio: Leandro tiene que confirmarlo.
- Si la app no puede borrar algo en el momento, lo marca y lo borra en el siguiente intento. No deja datos a medias.
- Prueba: cuenta ficticia con datos y fotos. Después de borrar, no debe quedar nada que se pueda leer.

## Bloque 3 · Sección «Cambios RETO ELESFIT 90» (nuevo)
- Aparece en Inicio. Muestra la foto de inicio y la de ahora de cada persona, de a pares.
- El consentimiento es **por foto**, en la app, con una casilla sin marcar por defecto: «Permito que ELESFIT publique esta foto en Instagram, en destacadas».
- Se puede retirar en cualquier momento, y la foto desaparece de la lista.
- Solo las fotos con consentimiento aparecen en la lista que usa Leandro. La publicación en Instagram la hace Leandro a mano.
- No se muestra a otras personas de la comunidad.
- Las fotos de Maribel, Rebeca y Rodrigo ya están en las destacadas de Leandro desde antes. No se cargan en la app por ahora.

## Pruebas
- App, servidor, navegador (tarjetas, borrado, sección de cambios), secretos.
- Capturas de Inicio, Ajustes, la confirmación de borrado y la sección de cambios a 390×844 y 360×640.

## Entrega
Rama, SHA completo, resultados de pruebas y capturas. Después PARÁ para revisión.
