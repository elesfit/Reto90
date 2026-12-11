# W1 · Cierre comercial de E01

Borrador de Claude (W1 comercial y comunicación), 11/12/2026. Meta: E01 listo para la revisión del **29/12/2026**.

Alcance decidido por Leandro el 11/12:
- Codex retoma la integración técnica, la seguridad, Firebase, Android y EPS.
- Claude se ocupa de lo comercial, la documentación, la comunidad y las condiciones, el lanzamiento y los contenidos, y la revisión visual con la Design Preview.
- No entran funcionalidades nuevas importantes hasta que la candidata (#72) pase las pruebas integrales de staging.
- E02, la tienda y los proyectos secundarios quedan en pausa.

Base revisada:
- landing en `main` `82fee55`;
- términos en la candidata [#72](https://github.com/elesfit/Reto90/pull/72) `aa1fa93` (incluye el #60 `ca72e6a`);
- plan de preventa en `claude/preventa-plan-dec03`;
- kit de comunidad en `claude/comunidad-kit-dec03`.

## 1. Decisiones de Leandro (bloquean la apertura comercial)

| # | Tema | Situación | Propuesta de W1 | Necesario antes de |
|---|---|---|---|---|
| D1 ✅ | **Botón de la inscripción general** (decidido 11/12: WhatsApp) | La landing abre directo el link de Mercado Pago (`CONFIG.linkPago`), sin pasar por la reserva de cupo del plan B. W0 bloquea la apertura comercial hasta resolverlo. | Plan B para E01: el botón general abre WhatsApp con un mensaje listo; Leandro manda el link y aprueba desde el panel, que descuenta cupo. Así se controlan los 70 cupos y el acceso, que hoy igual es manual. El link directo se puede volver a poner solo si el pago automático queda probado en staging. | 29/12 (la venta general abre el 19/1) |
| D2 | **Domicilio** en los términos | `[DECIDIR: domicilio]` en el punto 1. | Leandro informa el domicilio (fiscal o de contacto) y yo lo cargo. | 29/12 |
| D3 | **Monotributo y factura** | Los términos dicen «si necesitás factura, pedímela». | Inscribirse antes del 5/1 (ya anotado como pendiente de Leandro). | 5/1 |
| D4 | **Revisión legal** | Términos «no vigentes» en la candidata. | Una consulta única con un abogado o contador sobre los términos de #72. | antes de publicarlos como vigentes (5/1) |
| D5 | **Arrepentimiento: cómo se pide en E01** | El formulario de la app existe pero está apagado (`WITHDRAWAL_FORM_ENABLED=false`); la landing tiene un botón provisorio por WhatsApp. | Para E01, queda el botón por WhatsApp. El formulario se activa solo cuando pase staging. Los términos ya dicen «botón o WhatsApp». | 29/12 |
| D6 ✅ | **Descanso entre series** (decidido 11/12: 90 s) | 90 s por defecto, valor provisorio. | Confirmar 90 s o indicar el valor. | 29/12 |
| D7 | **Plan de preventa** | Borrador del 3/12 sin ajustar. | Revisarlo con las correcciones de la sección 2. | 20/12 (primer aviso a la lista: 21/12) |

## 2. Alineación de documentos

Verificado el 11/12 entre la landing (`main`) y los términos (#72):

| Punto | Landing | Términos | Estado |
|---|---|---|---|
| Fechas del reto | 1/2 al 1/5/2027 | igual | ✅ |
| Precios y cupos | $30.000 × 30 / $39.000 × 70 | igual | ✅ |
| Preventa y general | 5–18/1, 19–31/1 | igual | ✅ |
| Acceso | 24 h desde el pago | igual | ✅ |
| Arrepentimiento | hasta el 10/2/2027 | igual | ✅ |
| Garantía | 80 % + metas del día 1, pedido hasta el 8/5 | igual | ✅ |
| Cierre del ranking | 2/5 carga, 3–9/5 revisión, 15/5 reclamos | igual | ✅ |
| **Comunidad** | «Grupo de WhatsApp, vivos y corrección de técnica» | WhatsApp, vivos **y el muro de la app** | ⚠️ la landing no menciona el muro |

Correcciones propuestas (sin publicar; cada una necesita el OK de Leandro):
1. **Landing, bloque «04 Comunidad»:** sumar «y el muro de la app para compartir tus avances». Solo si el muro entra en E01; hoy depende de que pase staging (#71 o #72). Si no entra, hay que quitar «el muro de la app» de los términos antes de publicarlos.
2. **Plan de preventa:** dice «arrepentimiento: 10 días corridos desde el pago». Hay que cambiarlo a «hasta el 10/2/2027», como la landing y los términos.
3. **Landing, botón general:** hecho en esta rama. El botón abre WhatsApp, la página ya no incluye el link de Mercado Pago, y el paso «Pagás» explica que el link llega por WhatsApp. `scripts/test-landing-browser.mjs` lo verifica. Falta el OK de Leandro para publicarlo en `main`, antes del 19/1.

## 3. Lanzamiento y contenidos (Dic → 1/2)

| Fecha | Qué | Quién |
|---|---|---|
| 12–20/12 | 2 Reels por semana para captar la lista de espera; historia fija con el botón a WhatsApp | Claude (guiones), Leandro (grabar) |
| 21/12 | Primer aviso a la lista: «la preventa abre el 5/1» | Leandro, con texto de Claude |
| 28/12–3/1 | Pausa festiva: una historia de recordatorio | Leandro |
| 5/1 | Apertura de la preventa: mensaje privado con el link fundador | Leandro |
| 8, 13, 15 y 18/1 | Recordatorios, prueba social y último día | Claude (textos), Leandro |
| 19/1 | Apertura general: Reel, historia y aviso | Todos |
| 25–31/1 | Cuenta regresiva y preguntas frecuentes en historias | Claude |
| 1/2 | Arranque: bienvenida en el grupo y en la app | Leandro |

Los tres primeros Reels están en `docs/w1-reels-lanzamiento.md`, con voz en off y sin cámara. Los guiones van con las skills `elesfit-reel` y `elesfit-caption`; los mensajes de la comunidad están en `claude/comunidad-kit-dec03`.

## 4. Revisión visual (Design Preview)

- Revisar la candidata #72, en su Preview de CI y en la de Claude, en 360×640 y 390×844: inicio, registro, entrenar, reto 90, comunidad, perfil, términos y arrepentimiento.
- Documentar cada corrección en `docs/w1-e01-correcciones-visuales.md`, con pantalla, problema, propuesta y archivo dueño (W0/W2).
- No se cambia código de W0 ni de W2 sin coordinarlo antes en ESTADO.

## 5. En pausa hasta que pase staging

- Insignias de comunidad en 4 niveles: el diseño puede avanzar, pero el código se conecta después.
- E02, tienda y proyectos secundarios.
