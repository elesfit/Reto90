# Reto ELESFIT 90: tercer análisis (¿llegamos al 5/1 y al 1/2?)

**Qué es esto:** una revisión de qué tiene que estar listo para la preventa (5 de enero) y para el arranque (1 de febrero), comparada con lo que hay hoy en GitHub y en ESTADO.md al 6/12/2026.

**Base:** los primeros dos análisis miraron a las personas y al embudo. Este mira la preparación: textos, app, pagos, contenido y temas legales. Todo lo que dice «verificado» lo revisé en el repositorio. El resto viene de ESTADO.md.

---

## 1. Conclusiones principales

1. **Hay textos que se contradicen y hay que alinearlos antes de publicar el PR #59.**
   - La landing nueva dice que el arrepentimiento es «hasta el 10 de febrero».
   - Dos borradores de condiciones todavía dicen «10 días corridos posteriores al pago»: `mapa/legal.html` en el PR #24 (rama de Codex) y `docs/condiciones-comerciales-borrador.md` (rama `claude/textos-condiciones-dec03`). Verificado.
   - El backend no tiene un plazo programado, así que no hay que cambiar código. También verificado.
2. **El control del día 1 de la app no coincide del todo con lo que promete la landing.** Verificado en la candidata `integration/reto90-launch-dec03`.
   - La app ya registra peso, cintura, cadera, flexiones máximas, sentadillas en 60 segundos, plancha y goblet (repeticiones y peso).
   - **Falta:** una prueba de movilidad y un campo para las metas personales. La landing nueva promete las dos cosas.
3. **La app todavía no está integrada ni en producción.**
   - En `main` solo está la landing y el «Mi mapa» simple, sin cuentas.
   - La cuenta, el pago manual con cupos (PR #51, #53, #54 y #55), el formulario de arrepentimiento (#28) y la seguridad de Firebase (#43 y #44) están en borradores sin integrar.
   - Hay unos 30 PR abiertos.
   - La alerta de seguridad #42 sigue abierta.
   - Falta la prueba de punta a punta en staging.
4. **La preventa del 5/1 puede funcionar sin la app.**
   - Con un link de Mercado Pago, la planilla de cupos y el acceso dado a mano, se puede vender aunque la app no esté lista. Es el plan B que ya figura en ESTADO.
   - Lo que no puede faltar el 5/1 es el link fundador probado y un conteo de cupos confiable.
5. **Tres pendientes de Leandro con fecha: monotributo, domicilio y consulta legal.**
   - ESTADO pide inscribirse en el monotributo antes del 5/1, agregar el domicilio a las condiciones y hacer una consulta legal única.
   - A eso se suma ahora confirmar el arrepentimiento hasta el 10/2.
6. **El contenido de la fase 1 tiene que estar listo antes del 1/2.**
   - La landing dice que los videos de técnica «todavía están en producción».
   - Hay un piloto de demostraciones 2D en la rama `claude/e01-tecnica-piloto`, con 3 ejercicios.
   - La fase 1 (semanas 1 a 4) usa las rutinas A y B. Son los ejercicios que más importan para quien nunca entrenó.
7. **El orden de publicación de la landing importa.** Hay tres PR en borrador que tocan `index.html`: el #57 (Codex), el #58 y el #59. Conviene publicarlos de a uno, en este orden: #58, #59 y #57 si sigue vigente.

---

## 2. Camino crítico (qué tiene que pasar y cuándo)

| Hasta | Qué | Responsable | Si no llega |
| --- | --- | --- | --- |
| **13/12** | Arranca la difusión (anuncio del 7/12) | Leandro, con los guiones de Claude | La lista no crece a tiempo para el 5/1 |
| 13/12 | Decidir y publicar la landing (#58 y #59), con los textos legales alineados | Leandro, Claude | Se anuncia con condiciones viejas |
| 13/12 | Turno o trámite del monotributo, consulta legal (arrepentimiento y garantía) | Leandro | No se puede facturar el 5/1 |
| 20/12 | Control del día 1: formulario con las pruebas de la app más movilidad y metas | Leandro decide, Claude arma | La garantía no se puede medir |
| 20/12 | Integrar el plan B (#51, #53, #54 y #55) en la candidata y probarlo en staging | W0 / Codex | Se vende con la planilla y aprobaciones a mano |
| **4/1** | Decisión de pago: automático o plan B (puerta W0) | Leandro, W0 | Plan B |
| 4/1 | Link fundador de Mercado Pago creado y probado por Leandro con un pago chico | Leandro | No se puede abrir la preventa |
| 4/1 | Planilla de cupos y mensajes M3 y M4 listos | Leandro, Claude | Se sobrevenden o se pierden cupos |
| **18/1** | App en producción con cuentas, mapa, registro y controles | W0 / W2, OK de Leandro | Arranque con «Mi mapa» simple y el registro por formulario |
| 18/1 | Videos o demos de técnica de la fase 1 (rutinas A y B) | Leandro, Claude (demos 2D) | Más dudas y más correcciones en la semana 1 |
| 25/1 | Semana 0: bienvenida, formulario del día 1, elección de días | Leandro, quien administra el grupo | Semana 1 saturada |
| **1/2** | Arranque | | |

---

## 3. Recomendaciones (por prioridad)

1. **Alinear el arrepentimiento en todos los textos.**
   - En `docs/condiciones-comerciales-borrador.md` (mi rama) lo puedo cambiar yo.
   - En `mapa/legal.html` del PR #24 es tarea de Codex; queda anotado en ESTADO.
2. **Definir el formulario del control del día 1** con las pruebas que la app ya tiene, más dos cosas: una prueba de movilidad simple y 1 o 2 metas personales.
   - Hasta que la app tenga esos campos, usar Google Forms (gratis, ya elegido para la comunidad).
   - La otra opción es sacar «movilidad» de la landing.
3. **Preparar la preventa sin depender de la app:**
   - el link fundador probado;
   - la planilla de cupos (nombre, fecha, link enviado, pagó, acceso dado);
   - los mensajes listos.
4. **Pedirle a W0 una fecha de integración** del plan B y del formulario de arrepentimiento, y la prueba de punta a punta en staging antes del 20/12.
5. **Completar las demos de técnica de la fase 1.** Ya hay 3; las rutinas A y B tienen alrededor de 10 ejercicios. Puedo seguir con el resto en la rama del piloto.
6. **Publicar la landing en orden:** #58, después #59, y decidir si el #57 (identidad de Codex) sigue o se cierra.
7. **Resolver los pendientes legales y fiscales** (monotributo, domicilio y consulta única) antes del 5/1.

---

## 4. Qué puede hacer Claude ahora (sin tocar producción)

- Alinear el arrepentimiento en el borrador de condiciones y dejar la nota para Codex por el #24.
- Armar el formulario del control del día 1 (preguntas listas para copiar en Google Forms) y ajustar el texto de la landing si se decide sacar «movilidad».
- Escribir el guion del Reel de anuncio del 7/12 y de las piezas de la etapa 1.
- Armar la planilla de cupos y de la lista de espera (columnas y fórmulas, sin datos reales).
- Seguir con las demos 2D de técnica de la fase 1.
