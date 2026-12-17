# Piloto cerrado · 11 al 24/1/2027

**Qué es:** 5 a 8 personas de confianza usan la app dos semanas como si fuera el reto, antes del 1/2.
**Para qué:** encontrar lo que una persona real no entiende o rompe, cosas que Leandro y Claude ya no ven porque conocen la app.
**Dónde:** staging, en una edición de prueba aparte. No toca producción, ni el cupo real, ni la venta.
**Requisito:** la prueba interna (`docs/w1-prueba-interna-staging.md`) pasó sin fallos bloqueantes.

## Reglas del piloto

- **Gratis y sin compromiso.** Nadie paga. No es el reto ni da lugar en el reto.
- **Datos inventados.** Staging no es para datos reales (runbook de staging). Cada persona usa un **seudónimo** como usuario. Peso y medidas inventados o vacíos; fotos de objetos, nunca de personas. Pasos, entrenos y hábitos sí pueden ser los reales: es lo que queremos probar.
- **Cuentas a cargo de Leandro.** Mails con alias de Leandro (`tumail+piloto1@gmail.com`…). Leandro le pasa a cada uno su usuario y contraseña por privado. Así la recuperación de contraseña llega a Leandro y no se guarda el mail de nadie. **Decidido por Leandro (17/12/2026).**
- **Se borra al final.** El 31/1 se eliminan las cuentas y los datos del piloto en staging.

## Antes del lunes 11/1 (Codex · W2)

- [ ] Mismo SHA que pasó la prueba interna, más los arreglos aprobados, publicado en staging (app, servidor y reglas). SHA anotado en ESTADO.
- [ ] Edición simulada nueva con fechas `2027-01-11` y `2027-04-12` (lunes, 91 días). **Depende de W0:** en #74 el opt-in `ELESFIT_STAGING_INTERNAL_QA` solo acepta las fechas de la prueba interna (21/12 y 22/3), así que hace falta un cambio chico antes del 8/1. Las cuentas de la prueba interna dejan de servir; se usan cuentas nuevas.
- [ ] Gate de seguridad de W0/W2 vigente (mismo criterio que la prueba interna).
- [ ] APK «ELESFIT QA» nueva, del mismo SHA (la de diciembre vence el 31/12), para pasar a quien tenga Android.
- [ ] Igual que en la prueba interna: Mercado Pago, E02, fotos privadas remotas, purga y cron apagados. Las fotos del control quedan solo en el celular de cada persona.
- [ ] Comunidad prendida.

## A quién invitar

5 a 8 personas, mezcladas a propósito:
- 2 que entrenan seguido y 2 que casi no entrenan;
- al menos 3 con Android (para los pasos) y 2 con iPhone (entran por el navegador);
- al menos 1 de más de 45 años o poco acostumbrada a apps;
- nadie del equipo técnico.

### Mensaje de invitación (WhatsApp, por privado)

> ¡Hola! Estoy por lanzar el Reto ELESFIT 90 y antes quiero probar la app con muy poca gente de confianza. Son 2 semanas, del 11 al 24 de enero, unos 5 minutos por día: entrenar con la rutina, cargar pasos y hábitos, y contarme qué no se entiende. Es gratis y no te compromete a nada. Usás un nombre inventado, y te pido que no cargues fotos tuyas ni datos reales de peso o medidas. ¿Te sumás?

### Mensaje con el acceso (cuando dice que sí)

> ¡Genial! Tu acceso de prueba:
> App: [link de staging] (en Android te paso también la app para instalar)
> Usuario: [seudónimo] · Contraseña: [contraseña]
> Arrancamos el lunes 11. Cualquier cosa rara, mandame captura por acá con lo que tocaste. ¡Gracias!

## Calendario

| Día | Participantes | Leandro | Claude |
| --- | --- | --- | --- |
| Jue 7/1 | — | Manda invitaciones. | — |
| Vie 8–Dom 10/1 | Reciben el acceso. Los de Android instalan el APK y activan pasos. | Crea las cuentas, **las aprueba desde el panel como si fueran ventas** y mide cuánto tarda. | Revisa que todos entraron. |
| Lun 11/1 | Día 1: ven el mapa y la rutina de hoy. Entrenan. | Mensaje de bienvenida en un grupo de WhatsApp del piloto. | — |
| 11–17/1 | Uso diario: entreno según el plan, pasos, hábitos. | Responde dudas; reenvía fallos a Claude. | Junta los fallos en ESTADO y los ordena por gravedad. |
| Dom 17/1 | Check-in semanal y control inventado. Encuesta 1. | Videollamada de prueba de 20 min por Meet (prueba de la videollamada de los domingos). | Resume la encuesta 1. |
| 18–24/1 | Segunda semana; se suma la comunidad: publicar un entreno y comentar el de otro. | Aprueba una foto (de un objeto) y modera un reporte. | Arreglos solo de fallos bloqueantes e importantes. |
| Dom 24/1 | Encuesta 2. Fin del piloto. | — | Informe del piloto. |
| Lun 25/1 | — | **Decide: va / va con cambios / se demora**. | Lista de lo que entra y lo que queda para después del 1/2. |
| 26–31/1 | — | — | Solo arreglos aprobados. Nada nuevo. |
| Dom 31/1 | Se les agradece; las cuentas se borran. | Agradece en el grupo (opcional: algún beneficio para el reto). | Pide a Codex borrar los datos del piloto. |

## Qué medimos

| Medida | Cómo | Bien si |
| --- | --- | --- |
| Entran solos | Cuántos entraron sin pedir ayuda el primer día | ≥ 80 % |
| Constancia | Días con algo cargado de 14 (lo ve Leandro en el panel) | Promedio ≥ 9 |
| Pasos en Android | Días con pasos del sensor sin cargarlos a mano | Sin días perdidos por fallo de la app |
| Fallos | Bloqueantes abiertos al 25/1 | 0 |
| Tiempo de aprobación | Minutos por persona en el panel (reservar + aprobar) | ≤ 2 min, para que 100 inscripciones entren en el plan manual |
| Lo entienden | Encuesta: «¿Sabés qué tenés que hacer hoy?» | Mayoría «sí, siempre» |

## Encuestas (Google Forms, gratis, sin pedir nombre)

**Encuesta 1 (17/1):**
1. ¿Pudiste entrar y empezar solo/a el primer día? (sí / con ayuda / no)
2. Del 1 al 5, ¿qué tan fácil fue saber qué tenías que hacer cada día?
3. ¿Qué parte de la app usaste más?
4. ¿Qué parte no entendiste o te pareció que no andaba?
5. ¿Te contó bien los pasos? (Android: sí / a veces / no · iPhone: los cargué a mano / no los cargué)
6. ¿Algo te molestó o te hizo dejar de usarla algún día?

**Encuesta 2 (24/1):**
1. Del 1 al 5, ¿qué tan probable es que recomiendes la app a un amigo que hace el reto?
2. ¿Usaste la comunidad? ¿Qué te pareció?
3. ¿El mapa y la racha te dieron ganas de volver al otro día? (mucho / algo / nada)
4. Si mañana arrancara el reto, ¿qué es lo primero que cambiarías?
5. ¿Pagarías $39.000 por 90 días con esto? (sí / tal vez / no) ¿Por qué?

## Si algo sale mal

- **Fallo bloqueante** (no entra, no guarda, se ven datos de otro): Leandro avisa en el grupo «estamos arreglando, no carguen nada hoy», y Codex y Claude priorizan solo eso.
- **Se ven datos de otra persona:** parar el piloto ese día y avisar a Codex (W2) como incidente de seguridad, aunque los datos sean inventados.
- **Al 25/1 sigue un bloqueante:** se lanza el 1/2 con lo que funciona y la parte rota se apaga, o Leandro decide demorar. Nunca se publica en producción algo que falló en el piloto sin su OK.
