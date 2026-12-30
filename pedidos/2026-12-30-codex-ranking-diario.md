# Pedido para Codex: ranking provisional desde el día 1, con revisión

**Fecha:** 30/12/2026
**Base:** `codex/app-final` ee469ee (en staging) + `claude/w1-app-final-review` 270f39b.
**Estado:** pedido. Se prueba en staging con usuarios ficticios. Producción no.

## 1. Qué cambia

El ranking se ve desde el día 1, no recién el día 98. Cada persona ve su posición y sus puntos al día, y la tabla se recalcula sin esperar al cierre.

Reglas que no cambian:
- **Ningún puesto se asigna por defecto.** La posición sale solo de datos verificados. Si una persona no tiene datos suficientes, aparece sin puesto, con el motivo.
- **El ranking es provisional.** Se etiqueta así en toda la pantalla. El texto dice que la posición puede cambiar tras la revisión.
- **Leandro revisa.** Cualquier inconsistencia o rareza, o sospecha de trampa, se marca para revisión y se avisa. Nada se corrige en silencio.
- **Placa, certificados y premios físicos quedan para después del reto,** cuando termine la revisión final. No se muestran ni se prometen en esta etapa.

## 2. Recalculo

- Se recalcula **después de cada sincronización** de entrenamientos, pasos, hábitos y pruebas.
- Y **una vez por día** a una hora fija (hora Argentina), como respaldo.
- Los cálculos usan el motor y los criterios ya aprobados en `backend/lib/eps-closing.mjs` y `backend/lib/ranking-policy.js`. No se cambian puntos ni reglas de elegibilidad.
- La sincronización y el cálculo quedan detrás de las banderas existentes (`WEEKLY_SYNC_ENABLED`, `EPS_RANKING_ENABLED`). Se activan primero en staging.

## 3. Lo que ve cada persona

- **Ranking:** tabla con posición, nombre visible y puntos, todos marcados como **Provisional**.
- **Mis puntos:** el desglose del día y la semana, para que vea el efecto de cada entrenamiento al instante o al día siguiente.
- **Aviso fijo** debajo de la tabla: «Posición provisional. Puede cambiar después de la revisión final del reto.»
- Las insignias de logros que ya están en la app se actualizan con el mismo ritmo.
- Quien quita el permiso de ranking desaparece de la tabla. No se muestra ni se calcula su fila.
- La app no pide puntos extra, sesiones extra ni pasos extra. Se evita presión por superar metas (reglamento, línea 24).

## 4. Lo que ve Leandro (panel)

- Lista de **alertas y rarezas** por persona: datos que no coinciden, entrenamientos fuera de patrón, saltos grandes de puntos, sincronizaciones duplicadas, permisos retirados.
- Cada alerta muestra el dato, la fecha y el motivo. No da veredicto. Leandro decide.
- Se puede marcar como revisada y dejar una nota privada.
- Ninguna alerta se hace pública. El panel es solo para Leandro.

## 5. Criterios de aceptación

- Con datos ficticios, el puesto cambia en el mismo día que el entrenamiento y la tabla se recalcula sin pasar el día 98.
- Una persona sin datos verificados aparece sin puesto y con el motivo, nunca en el primer lugar por defecto.
- Ningún puesto se publica como definitivo antes del cierre. La tabla final sigue cerrada hasta la revisión.
- Quien retira el permiso de ranking no aparece en la tabla ni en el cálculo.
- `node --test backend/tests/*.test.*` y `node --test mapa/tests/*.test.*` en verde, salvo las tres pruebas de reglas y Telegram que no corren en este entorno. `node scripts/check-secret-boundary.mjs` sin hallazgos.
- Capturas de Ranking y Mis puntos en 360x640 y 390x844, con el aviso visible.
- Se entrega a staging solo con el OK de Leandro. Producción no.

## 6. Decisiones de Leandro antes de implementar

1. ¿Hora fija del recálculo diario? Propuesta: 06:00 (hora Argentina).
2. ¿El aviso «Provisional» aparece también en la tabla de las personas o solo en su propio puesto?
3. ¿Qué rarezas cuentan como alerta? Propuesta inicial: sincronizaciones duplicadas, saltos de más del 30% de puntos en un día, entrenamientos sin fecha, permiso retirado con datos pendientes.

## 7. Entrega

- Rama `claude/ranking-diario`, sin tocar `main`.
- Mensaje en ESTADO con commit, capturas y lo que quedó pendiente de las decisiones del punto 6.
