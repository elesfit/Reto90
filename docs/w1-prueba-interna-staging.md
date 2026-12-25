# Prueba interna en staging · 26 al 30/12/2026

**Quién la hace:** Leandro desde su celular. Claude arma el guion y anota los fallos.
**Dónde:** solo en staging (`https://elesfit.com.ar/Reto90-staging/mapa/` y el APK «ELESFIT QA»).
**Con qué:** solo cuentas ficticias. Nada de fotos, medidas, nombres ni teléfonos reales.
**Fechas (25/12):** se corrió del 21–27/12 porque staging no estaba subido. Los «días» de abajo son bloques: hacé uno o dos por día, del 26 al 30/12, empezando apenas Antigravity (o Codex) confirme la sección 0. Los días 5 a 7 (pasos con el sensor) necesitan al menos 2 días seguidos con la APK.
**Objetivo:** recorrer de punta a punta lo que va a vivir un participante del 1/2 y lo que va a hacer Leandro en la venta (5–31/1). Si algo falla acá, se arregla del 31/12 al 2/1.

## 0. Antes de empezar (lo deja listo W2: Antigravity mientras Codex está pausado)

No arrancar hasta que estén estas casillas. Si falta una, avisar a Claude.

- [ ] Staging publicado con **un solo SHA** para la app, el servidor (Worker `api-staging`) y las reglas. El SHA queda anotado en ESTADO.
- [ ] Ese SHA es el de [PR #74](https://github.com/elesfit/Reto90/pull/74) (`0e72264` al 17/12, CI 4/4 aprobada) o uno posterior anotado por W0. Incluye #72 y los 2 arreglos de mapa y ranking.
- [ ] W0/W2 levantaron el gate de seguridad: autenticación real con la credencial nueva del Worker verificada con una cuenta ficticia, y plan de vuelta atrás comprobado (runbook `docs/w0-qa-internal-dec17.md`).
- [ ] Contador de cupos: W2 constató que el de staging está vacío o es solo de cuentas ficticias, y lo creó con `scripts/init-staging-manual-capacity.mjs` si no existía. **No se reinicia ni se borra.** Si no arranca en 0, en el paso 2.1 se anota el valor inicial y los pasos siguientes se miden contra ese valor.
- [ ] Paquete de ensayo con `ELESFIT_STAGING_INTERNAL_QA=true` y las fechas `2026-12-21` y `2027-03-22` (lunes, 91 días) en la app y en el Worker. Sin esto, la persona aprobada ve la cuenta regresiva y no se puede probar la semana.
- [ ] Formulario de arrepentimiento y respaldo inicial/semanal prendidos (los activa ese mismo opt-in). Mercado Pago, E02, fotos privadas remotas, purga y cron **siguen apagados**: es lo esperado.
- [ ] Comunidad prendida en staging (sin purga automática).
- [ ] APK «ELESFIT QA» (`com.elesfit.reto90.staging`) del mismo SHA. La del CI de `0e72264` (artefacto 17085374553) **vence el 31/12** y no sirve para el piloto. Instalarla recién cuando la app nueva esté desplegada: antes carga el staging viejo.
- [ ] Cuenta admin de Leandro funcionando en `/Reto90-staging/mapa/admin/`.
- [ ] Alerta #42: resultado registrado en ESTADO. Que el PR #42 figure cerrado no alcanza: falta el consumo por credencial.

**Control de seguridad, lo primero el día 1:** en el celular, abrir la app de staging. Si en algún lado aparece «producción», o si los datos que cargás aparecen en la app real (`elesfit.com.ar/mapa/`), **parar todo** y avisar.

## Cuentas de prueba

Crear estas 5 cuentas desde la app de staging (botón «Crear cuenta»). Mails: alias de Leandro (por ejemplo `tumail+fund1@gmail.com`). Contraseñas: inventadas, anotadas fuera del repo.

| Usuario | Para qué |
| --- | --- |
| `prueba.fund1` | Fundador que paga a tiempo |
| `prueba.fund2` | Fundador cuyo link vence sin pagar |
| `prueba.general` | Inscripción general |
| `prueba.retiro` | Pide arrepentimiento y se le retira el acceso |
| `prueba.android` | Usa el APK, cuenta pasos con el sensor |

## Cómo anotar un fallo

Mandá por chat a Claude, uno por mensaje:

> **Paso 2.4** · pantalla: Inscripciones · hice: toqué «Aprobar solicitud» · pasó: no cambió nada · esperaba: «Inscripción aprobada, cupo descontado» · captura adjunta

Capturas sí; datos reales no. Claude los junta en ESTADO con prioridad: **bloqueante** (no se puede vender o entrenar), **importante** (molesta pero hay vuelta) o **detalle**.

---

## Día 1 · Inscripción y aprobación (≈ 40 min)

### 1. El participante se inscribe
| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 1.1 | Abrí la app de staging en el navegador del celular. | Pantalla de bienvenida en una sola pantalla, sin deslizar. | |
| 1.2 | «Crear cuenta» con `prueba.fund1`, «Enviar solicitud». | «Cuenta creada.» y la solicitud queda pendiente. | |
| 1.3 | Cerrá sesión y volvé a entrar con «Ingresar». | Entra y muestra que la inscripción está pendiente de aprobación. | |
| 1.4 | Repetí 1.2 con `prueba.fund2`, `prueba.general` y `prueba.retiro`. | Las 4 aparecen pendientes en el panel. | |

### 2. Leandro reserva, cobra y aprueba (panel admin)
| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 2.1 | Entrá al panel, pestaña **Inscripciones**. Anotá los números del contador. | Arriba: «Fundador: 0 aprobados de 30 · quedan 30» (o el valor inicial que dejó W2). Desde acá, cada paso se mide contra ese número. | |
| 2.2 | En `prueba.fund1` tocá «Aprobar solicitud» **sin** elegir precio. | «Elegí el precio pagado antes de aprobar.» No aprueba. | |
| 2.3 | Elegí Fundador · $30.000 y tocá «Link enviado: reservar cupo». | «Cupo reservado por 48 h. Ya podés enviar el link.» El contador muestra 1 reservado. | |
| 2.4 | (Simulá que pagó.) Tocá «Aprobar solicitud» con Fundador y cohorte **Febrero 2027** (no elijas «Mayo 2027»: es la cohorte de prueba de staging). | «Inscripción aprobada, cupo descontado». Contador: 1 aprobado, 0 reservados. | |
| 2.5 | En `prueba.fund2` reservá link Fundador y después «Liberar cupo (link vencido o sin pago)». | «Cupo liberado. Auditoría registrada.» El contador vuelve atrás. | |
| 2.6 | En `prueba.general` elegí General · $39.000, «Link enviado: reservar cupo» y después «Aprobar solicitud». La inscripción general también se reserva antes de mandar el link (landing: «te confirmo el cupo y te mando el link»). | «Cupo General reservado por link» y, al aprobar, «General: 1 aprobados de 70 · quedan 69», sin contarse dos veces. | |
| 2.7 | Aprobá `prueba.retiro` como Fundador. | Contador fundador: 2 aprobados. | |
| 2.8 | Pestaña **Registro**. | Están las reservas, la liberación y las aprobaciones de hoy. | |
| 2.9 | Medí cuánto tardaste en 2.3 + 2.4 para una persona. | Anotalo. Sirve para saber si el plan manual aguanta 100 personas. | |

### 3. El participante entra
| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 3.1 | Entrá como `prueba.fund1`. | Ya no dice pendiente: abre la app completa del reto. | |
| 3.2 | Entrá como `prueba.fund2` (nunca aprobado). | Sigue pendiente. No ve la app del reto. | |
| 3.3 | Con `prueba.fund2`, probá abrir a mano `.../mapa/#reto90` y otras secciones bloqueadas (asesorías, tienda, recetario). | No abre nada bloqueado, ni escribiendo la dirección. | |

## Día 2 · Entrenar y registrar (≈ 30 min, con `prueba.fund1`)

| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 4.1 | **Inicio**. | Día del reto, entrenos, pasos y hábitos, sin superposiciones. | |
| 4.2 | **Entrenar** → la rutina de hoy. Abrí un ejercicio, tocá play. | Se ve la animación de técnica (fotogramas), sin videos. | |
| 4.3 | Marcá las series con el check y terminá el entrenamiento. | Queda guardado; el descanso entre series es de 90 s. | |
| 4.4 | Cerrá la app del todo y volvé a abrir. | El entrenamiento sigue marcado. | |
| 4.5 | Cargá pasos a mano y marcá los hábitos del día. | Se suman en Inicio y en la racha. | |
| 4.6 | **Reto 90**. | El mapa con personajes muestra el día 2 de 90. | |
| 4.7 | **Nutrición**. | El plato se ve entero, sin cortar el título. | |
| 4.8 | Compartí el entrenamiento como imagen. | Sale la imagen con el logo. | |

## Día 3 · Controles y privacidad (≈ 20 min)

| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 5.1 | Con `prueba.fund1`, **Evolución** → control inicial. Cargá peso y medidas **inventadas**. Foto: una imagen cualquiera (una pared, no una persona). | Cada campo muestra «Guardado ✓». La foto queda **solo en el celular**: en esta prueba las fotos privadas remotas están apagadas. | |
| 5.2 | Entrá como `prueba.general`. | No ve nada de lo que cargó `prueba.fund1`. | |
| 5.3 | Panel → **Participantes**. | Leandro ve las medidas del control de `prueba.fund1` (respaldo inicial). **No** ve la foto: es lo esperado mientras las fotos remotas estén apagadas. | |
| 5.4 | **Ranking** en la app. | Muestra el texto de la etapa (no «EPS en preparación») y no muestra peso, fotos ni medidas de nadie. | |

## Día 4 · Comunidad (≈ 20 min)

| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 6.1 | Con `prueba.fund1`, publicá un entrenamiento en la comunidad. | Aparece en el muro. | |
| 6.2 | Con `prueba.general`, comentá y dale «fuerza». | Lo ve `prueba.fund1`. | |
| 6.3 | Publicá con una foto (de un objeto). | Queda esperando aprobación; no se ve hasta que Leandro la aprueba en el panel → **Comunidad**. | |
| 6.4 | Reportá la publicación desde 3 cuentas distintas. | Se oculta sola y aparece en la cola de reportes del panel. | |
| 6.5 | Cambiá a «Solo amigos» en una cuenta. | Lo nuevo de esa cuenta deja de verse para quien no es amigo. | |

## Días 5 a 7 · Android y uso real (≈ 10 min por día)

| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 7.1 | Instalá el APK «ELESFIT QA». Creá `prueba.android`; aprobalo como General. | El ícono es el 90+EF. Entra a la app. | |
| 7.2 | En Inicio, «Pasos de hoy» → activar. Aceptá el permiso de actividad física. | Pide el permiso y queda contando. | |
| 7.3 | Caminá 10 minutos con la app **cerrada**. | Al abrir, los pasos subieron. | |
| 7.4 | Al día siguiente, sin abrir la app desde la noche. | Los pasos del día anterior quedaron guardados y hoy arranca de cero. | |
| 7.5 | Usá `prueba.fund1` los 3 días como un participante: entrenar, pasos, hábitos, check-in. | Racha sube; si faltás un día de descanso del plan, no se corta. | |
| 7.6 | Apagá los datos y el wifi, cargá algo, volvé a prender. | O se guarda y sincroniza, o avisa claro que no se guardó. Anotá cuál. | |

## Día 7 · Arrepentimiento y retiro (≈ 15 min)

| # | Hacé | Tiene que pasar | ✓ |
| --- | --- | --- | --- |
| 8.1 | Abrí el formulario de arrepentimiento (sin iniciar sesión) y mandá un pedido ficticio para `prueba.retiro`. | «Solicitud de prueba recibida. Número de trámite: EF-…». | |
| 8.2 | Panel → **Inscripciones** → bandeja de arrepentimiento. | Aparece el pedido con su número. | |
| 8.3 | Panel → **Participantes** → «Retirar de E01», usuario `prueba.retiro`, motivo sin datos personales, confirmar. | «@prueba.retiro quedó retirada de E01. La cuenta sigue activa y el cupo sigue ocupado.» | |
| 8.4 | Entrá como `prueba.retiro`. | Inicia sesión pero ya no ve el reto. No aparece en el ranking. | |
| 8.5 | Mirá el contador Fundador. | No cambió (el cupo devuelto sigue ocupado, decisión de Leandro). | |

## Resultado

**Qué no se prueba acá (apagado a propósito):** cobro automático de Mercado Pago, E02, fotos privadas remotas, purga de la comunidad y tareas programadas. Si algo de esto aparece prendido, es un fallo.

**Pasa** si no queda ningún fallo **bloqueante** abierto el 2/1. Con eso, Leandro decide publicar en producción el 3/1.

**No pasa** si falla cualquiera de estos: 1.2, 2.3, 2.4, 3.1, 3.3, 4.3, 4.4, 5.2, 7.3 o el control de seguridad. En ese caso se arregla y se repite solo ese bloque.

## Anexo · prueba de humo en producción (3/1, después del OK de Leandro)

Para no gastar cupos reales, en producción **no se aprueba a nadie de prueba**.

1. Abrir `elesfit.com.ar/mapa/` y la landing: abren, los precios y fechas coinciden (fundador $30.000 del 5 al 18/1; general $39.000 del 19 al 31/1; inicio 1/2).
2. Crear `prueba.humo` → queda pendiente.
3. En el panel de producción: contador «Fundador: 0 aprobados de 30» y General 0/70. **Rechazar** `prueba.humo` (rechazar a un pendiente no ocupa cupo).
4. El panel de staging y el de producción no se mezclan: lo de esta prueba no aparece en staging.
5. Una persona aprobada en producción antes del 1/2 ve la cuenta regresiva «Prepará tu comienzo». (Se ve recién con el primer aprobado real del 5/1; revisarlo ese día.)
