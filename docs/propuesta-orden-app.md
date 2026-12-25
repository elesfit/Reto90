# Propuesta · Ordenar la app antes del 1/2

Estado: **propuesta para decidir** (Leandro). No está implementada.
Base: las capturas que mandó Leandro el 25/12 con la versión de staging #74 (`0e72264`).

## El problema, en una línea

Hoy la misma información aparece 3 o 4 veces, casi todos los botones son rojos y grandes, y funciones importantes (Comunidad, Ranking) están escondidas dentro de Perfil. No hay una acción principal clara por pantalla.

## Lo que se repite hoy

| Dato | Dónde aparece |
|---|---|
| Pasos de hoy | Inicio (tarjeta chica), Inicio (anillo grande), Inicio (gráfico semanal), Reto 90 (misión) |
| Día / semana / fase | Inicio, Reto 90 (dos veces), Entrenar, Perfil (dos veces) |
| Racha | Inicio, Evolución, Perfil (dos veces) |
| Progreso del reto | Reto 90 (arriba, «Progreso del reto» y «El camino»), Perfil («Reto 90 · día 5/90», «Estadísticas») |
| Logros | Evolución («Mis logros 0 de 4») y Perfil («Insignias 0 de 24»): dos sistemas distintos |
| Ranking | Inicio, Perfil → Herramientas |
| Comunidad | Perfil → tarjeta, Perfil → Herramientas |
| Nutrición | Inicio, Perfil → Herramientas |
| Técnica del ejercicio | botón ▶, «Ver músculos» y «Ver técnica» dentro de cada ejercicio |

## Propuesta: 4 pestañas y el perfil en la foto

Barra de abajo: **Hoy · Entrenar · Progreso · Comunidad**. El perfil se abre tocando la foto de arriba (ya existe).

### 1. Hoy (hoy «Inicio» + «Misión de hoy»)
Una sola pregunta: *¿qué tengo que hacer hoy?*
1. **Tarjeta principal:** «Te toca: Sesión 1 · Rutina A» → **Iniciar entrenamiento** (el único botón rojo de la pantalla).
2. **Lista de hoy**, tres renglones con tilde: pasos (`0 / 7.000 · Cargar`), comida (`Marqué mi hábito`), control (solo cuando corresponde: «Control del día 1 · Cargar»).
3. **Semana** con puntitos debajo de cada día (hecho / parcial / pendiente).

Sale de Hoy: el anillo grande de pasos y el gráfico semanal (van a Progreso), y las tarjetas Nutrición, Anatomía y Ranking (ver más abajo dónde quedan).

### 2. Entrenar
Queda casi igual, con estos ajustes:
- Un solo botón de técnica (▶) que abre video, técnica y músculos juntos. Salen «Ver músculos» y «Ver técnica» como botones aparte.
- La sesión se marca hecha **sola** al llegar a las cargas mínimas; sale la casilla «Marcar sesión como hecha».
- «Compartir mi entrenamiento» aparece recién cuando hay al menos una serie hecha.
- Registro por tiempo / peso corporal, serie anterior automática y tick visible: ya preparado en `claude/w1-ejercicios-registro`.

### 3. Progreso (hoy «Reto 90» + «Evolución» + «Estadísticas»)
Tres secciones arriba: **Resumen · El camino · Logros**.
- **Resumen:** peso, constancia de 90 días, pasos de la semana, racha, fuerza, adherencia, marcas. Una tarjeta por dato, sin repetir.
- **El camino:** el mapa con el personaje y las 13 semanas (lo que hoy es Reto 90). Sale «Progreso del reto 0/13» porque ya lo dice el mapa.
- **Logros:** un solo lugar con todas las insignias (las 4 de hitos + las de comunidad + Embajador si se aprueba). «0 de 28» en lugar de «0 de 4» y «0 de 24» en dos lados.

### 4. Comunidad (hoy escondida en Perfil)
Muro, **Ranking** de la edición e **Invitar a un amigo**. Es lo que genera pertenencia y contenido para Leandro: tiene que estar a un toque, no a tres.

### Perfil (al tocar la foto)
- Foto, nombre, dónde entrenás, objetivo, vista clara u oscura.
- **Herramientas** en una lista simple (renglones, no botones rojos): Nutrición y comidas, Lista de compras, Atlas muscular, Instalar la app (solo si no está instalada), Escribir a Leandro.
- **Cerrar sesión** como texto al final, no como botón rojo.
- **Tu grupo** como texto («Grupo: Febrero 2027»), no como selector: el participante no lo elige.
- Sale de la vista normal: «Respaldo semanal · Comparar y sincronizar» y «Privacidad de fotos iniciales · Retirar copia remota». Son técnicos; si hacen falta, van a un «Avanzado» plegado. Las fotos remotas están apagadas en E01, así que esa tarjeta hoy no aplica.

## Dónde va cada función (nada escondido, nada repetido)

Regla: cada función vive **donde se usa**, y además en un único menú de Perfil para quien la busque.

| Función | Dónde aparece | Cómo se llega |
|---|---|---|
| Entrenamiento del día | Hoy (tarjeta principal) y pestaña Entrenar | 1 toque |
| Técnica y músculos | Dentro de cada ejercicio (botón ▶ abre video + técnica + músculos) | 1 toque desde el ejercicio |
| Atlas muscular completo | Perfil → Herramientas | 2 toques |
| Nutrición (guía y comidas) | Hoy, en el renglón «Comida»: «Ver qué comer hoy ›» | 1 toque |
| Lista de compras | Dentro de Nutrición, arriba | 2 toques |
| Pasos | Hoy (renglón «Pasos · Cargar») | 1 toque |
| Control (peso, medidas, fotos) | Hoy, solo cuando toca; siempre en Progreso → Resumen | 1 toque |
| Racha, constancia, marcas | Progreso → Resumen | 1 toque |
| Mapa del personaje y 13 semanas | Progreso → El camino | 1 toque |
| Logros e insignias | Progreso → Logros | 1 toque |
| Muro, ranking, invitar | Pestaña Comunidad | 1 toque |
| Dudas / escribir a Leandro | Perfil y un «?» chico arriba | 1 toque |

Así nada queda a más de 2 toques, y ninguna función tiene dos caminos que lleven a pantallas distintas.

## Regla visual para todas las pantallas

- **Un solo botón rojo por pantalla:** la acción principal. El resto, botones grises o de borde.
- Acciones que borran o salen (Quitar foto, Cerrar sesión, Retirar) en texto neutro, nunca en rojo lleno.
- Texto de ayuda en una línea; si hace falta más, un «¿Qué es esto?» que se despliega.

## Cosas rotas que se ven en las capturas

1. **Objetivo actual:** la casilla «Autorizo…» y los botones «Recuperar objetivo» y «Guardar objetivo en mi cuenta» se superponen y quedan desalineados.
2. **Tu grupo:** aparece como selector desplegable. Verificar que no deje cambiar de cohorte; si es solo visual, pasarlo a texto.
3. **Tick de serie:** casi invisible (ya arreglado en `claude/w1-ejercicios-registro`).
4. **Notas de la sesión:** dice «Se guardan solo en este celular»; está bien, pero conviene que el texto sea más chico y gris.

## Qué entra antes del 1/2 y qué después

| Antes del 1/2 (semana de arreglos, bajo riesgo) | Después del lanzamiento |
|---|---|
| Regla de un botón rojo; acciones de salir/borrar en neutro | Juntar los dos sistemas de logros en uno |
| Sacar duplicados de Inicio (anillo, gráfico, tarjetas sueltas) | Rediseñar Progreso con las tres secciones |
| Mover Comunidad y Ranking a una pestaña | Auto-marcar la sesión al llegar a las cargas mínimas |
| Perfil: herramientas como lista, «Avanzado» plegado, grupo como texto | Un solo botón de técnica |
| Arreglar el bloque de Objetivo | |

Todo lo de la izquierda es mover y esconder: no cambia datos, ni reglas, ni el servidor.

## Quién lo hace

La app es de W2 (Codex, vuelve ≈ 28/12). Para no pisarnos: Leandro decide esta propuesta, W0 la integra en la semana de arreglos (31/12–2/1) junto con `claude/w1-ejercicios-registro`, y se repite el Día 2 del guion de la prueba interna para verificar.

## Decisiones para Leandro

1. ~~¿Van las 4 pestañas?~~ **Aprobado por Leandro el 25/12:** Hoy · Entrenar · Progreso · Comunidad, con el perfil en la foto. La estética la trabaja Antigravity (W2 temporal) sobre esta estructura.
2. ¿El mapa del personaje queda dentro de Progreso («El camino») o preferís que siga teniendo pestaña propia?
3. ¿Hacemos antes del 1/2 solo la columna izquierda de la tabla, o también algo de la derecha?
