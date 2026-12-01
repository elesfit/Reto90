# Pagos ELESFIT — arquitectura prevista (no activada)

El primer alcance es Checkout Pro para el reto en ambiente de prueba. No desplegar rutas de cobro ni utilizar credenciales reales hasta autorización. Firestore sigue siendo la fuente de verdad; no crear un ledger D1 ni duplicar cuentas.

## Contrato de dominio (propuesta, sin colecciones creadas)

| Entidad | Datos mínimos |
|---|---|
| Producto/oferta/versionado | ID, servicio, edición, tipo digital/físico/personalizado, país, moneda, monto entero en unidad mínima, vigencia, duración, beneficios |
| Orden | ID aleatorio servidor, UID, oferta/versionado, importe y moneda calculados en servidor, entorno, estado, vencimiento |
| Transacción | Proveedor, cuenta comercial, ID externo único por proveedor/entorno, orden, estado verificado, importe/moneda, comisiones/neto si disponible, referencia de evento |
| Evento | ID de proveedor, estado de procesamiento, fecha, hash/referencia mínima, resultado; no almacenar payloads con datos personales innecesarios |
| Permiso | Servicio/edición, UID, referencia a orden confirmada, estado/vigencia; para reto reutilizar `enrollments`, no segundo registro de acceso |

Estados previstos: pendiente, aprobado, rechazado, cancelado, reembolsado, reembolso parcial, contracargo, expirado. Reembolsos/contracargos no borran el historial. No dar acceso de forma retroactiva a otro UID, edición, moneda o importe. Cupones, precios, descuentos y beneficios se resuelven en servidor; las renovaciones requieren consentimiento. Idempotencia por ID de operación, proveedor y entorno; reconciliación con cuenta comercial y API oficial. Los cambios de pago/permiso/auditoría deben ser atómicos, conservando decisiones manuales y casos excepcionales.

## Interfaces futuras

`createCheckout(order)`, `authenticateNotification(request)`, `getVerifiedTransaction(providerId)`, `normalizeTransaction(snapshot)`, `getRefunds` / `getSubscription` según capacidad. Implementar cada adaptador separado; el dominio de otorgamiento de acceso no depende del proveedor. Nunca almacenar tarjetas ni claves en cliente/repositorio. Los webhooks son una entrada distinta del CORS de navegador: autenticación específica del proveedor, tamaño acotado, rate limit, registro de evento mínimo y consulta de API oficial. No confiar exclusivamente en los estados enviados por navegador ni evento de webhook, ni sumar por duplicados. Verificar identificación de comerciante, entorno de prueba/producción, moneda, monto y referencia de orden. Los fallos de verificación dejan el acceso pendiente. Avisos y reintentos sin PII.

## Proveedores y distribución

- Mercado Pago: primera evaluación Checkout Pro Argentina. Documentación oficial de notificaciones [Checkout Pro](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications). Probar firma y consulta de recurso; checkout sandbox, eventos repetidos, rechazados, reembolsos y reconciliación. Mantener aprobación manual del reto hasta validación y autorización.
- PayPal/otros: evaluar disponibilidad real para comercio argentino, monedas, liquidación, costos, suscripciones, API, verificación y requisitos fiscales; no elegir ni contratar hoy.
- Hotmart: mantener enlace/entrega existente de recetario, integración de compras y biblioteca posterior.
- Google Play: revisar clasificación de cada SKU antes de distribuir. La [política oficial](https://support.google.com/googleplay/android-developer/answer/9858738) exige generalmente su sistema para compras digitales dentro de apps Play y limita derivación a medios externos; tiene reglas y excepciones específicas según producto, programa y zona. Productos físicos y servicios físicos tienen reglas distintas. No presumir que asesoría online personalizada queda automáticamente exceptuada; revisar composición de servicio y contenido. Hasta revisión, app nativa solo muestra información del recetario sin enlace de compra; web puede consultar página comercial existente. No incorporar checkout nativo ni links a pasarelas digitales en la app Play sin revisión y habilitación explícita del canal.

## Criterios antes de activación

Pruebas con cuentas y dinero de prueba, fraude/tampering defensivo mediante inputs unitarios, conciliación, caída/latencia/reintentos, revocaciones, cancelaciones, reembolsos, duplicados y estados fuera de orden; revisión de seguridad/IAM, términos/cancelación, privacidad, impuestos/facturación y comisiones. No activar credenciales, webhooks de producción ni cobros reales sin autorización. Este documento no elige precios ni crea servicios, colecciones o cuentas nuevas.

## Revisión de opciones y canal (1/12/2026)

| Opción | Uso candidato | Validación antes de adoptar |
|---|---|---|
| Mercado Pago Checkout Pro | Web Argentina, primer flujo del reto | Confirmar aplicación, credenciales y cuentas de prueba aisladas; probar notificaciones y obtener transacción por API oficial. La documentación contempla [cuentas de prueba](https://www.mercadopago.com.ar/developers/en/docs/checkout-pro-preferences/test-accounts) y [notificaciones](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications). No activar cobros. |
| PayPal | Cobros web internacionales candidatos | [PayPal Business Argentina](https://www.paypal.com/ar/business/paypal-business-fees) publica tarifas para vendedores AR y transacciones internacionales. Verificar condiciones y costos efectivos de la cuenta ELESFIT, moneda de liquidación, retiro, suscripciones, contracargos y obligaciones fiscales antes de elegirlo; no presupone habilitación de cuenta. |
| Hotmart | Recetario existente | Mantener oferta y entrega actuales; futura verificación de compras mediante integración autorizada; no migrar ni duplicar hoy. |
| Google Play Billing | Compras digitales dentro de app distribuida por Play | [Política oficial](https://support.google.com/googleplay/android-developer/answer/9858738): productos digitales, funcionalidad y suscripciones fitness normalmente se someten a Billing; bienes/servicios físicos tienen reglas diferentes. No asumir que el reto o una asesoría online queda exceptuada, ni implementar links de cobro externo sin revisión del programa, territorio, SKU y cuenta. |

Decisión: continuar el reto con aprobación administrativa mientras se prepara el contrato común y las pruebas. El primer adaptador real será Mercado Pago sandbox web cuando exista entorno y autorización; pagos nativos bloqueados. Ninguna tasa comercial se fija en código ni se contrata un proveedor adicional como parte de esta fase.

### Contrato puro implementado, sin integración activa

`backend/lib/payment-domain.js` define una orden inmutable exclusivamente sandbox para el reto (UID, oferta versionada, edición/cohorte, comercio, proveedor, referencia, moneda e importe en unidades mínimas) y un plan de conciliación. Valida la correspondencia de una observación que el futuro adaptador debe haber obtenido de la API oficial; no constituye por sí mismo autenticación de proveedor. Rechaza discrepancias, transacciones distintas, estados inconsistentes; no repite otorgamiento ante duplicados o eventos antiguos. Un pago confirmado propone otorgamiento, un reembolso íntegro o contracargo confirmado propone revocación, un reembolso parcial o cambio ambiguo exige revisión humana. No hay ruta, checkout, webhook, llamada externa, base nueva ni cambio de inscripciones; los valores de las pruebas son ficticios. Antes de conectar el adaptador real, implementar verificación autenticada, idempotencia global por proveedor/comercio/transacción, persistencia atómica de orden+permiso+auditoría, conflictos y conciliación. No interpretar la función como permiso para conceder acceso ni como procesamiento de dinero.

### Preparación del primer proveedor

`backend/lib/mercadopago-sandbox.js` normaliza offline una respuesta que deberá obtenerse independientemente de `GET https://api.mercadopago.com/v1/payments/{id}`. La [referencia oficial Checkout Pro](https://www.mercadopago.com.ar/developers/es/reference/online-payments/checkout-pro-preferences/get-payment/get) confirma ID, comercio, referencia, moneda, monto y devolución. Se exige `live_mode === false` explícito como precaución; si la cuenta o respuesta de pruebas real no incluye ese dato, se requiere revisión, nunca relajar automáticamente. Se valida el ID esperado, importe en centavos sin multiplicaciones en coma flotante, merchant, referencia e instante. Solo ARS; USD/EUR siguen definidos en dominio multiproveedor. Estados intermedios no otorgan acceso; devolución parcial exige revisión; estados desconocidos o contradictorios se rechazan. Se descartan datos de pagador y tarjeta. Cinco pruebas sintéticas cubren esta transformación y conciliación; no se ejecutó ninguna llamada a Mercado Pago.

La [guía oficial de notificaciones Checkout Pro](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/additional-settings/optional-notifications) describe validación de firma mediante encabezados y `data.id`; antes de recibir eventos se debe comprobar la variante de Checkout Pro usada, APIs de pagos/órdenes, SDK o verificación de firma correspondiente, guardado durable/idempotente, timestamps y política de reintentos. No conectar el normalizador al webhook ni aceptar el cuerpo del evento como una respuesta de API. Falta comprobar un pago real de prueba, credenciales sandbox y autorización comercial. No se habilita un enlace, cobro o permiso automático en este cambio.

`backend/lib/mercadopago-sandbox-client.js` añade la consulta de solo lectura del recurso de pago. Requiere staging, `MP_SANDBOX_ENABLED=true`, `MP_SANDBOX_CREDENTIALS_CONFIRMED=true`, `MP_SANDBOX_MERCHANT_ID` y secreto `MP_SANDBOX_ACCESS_TOKEN`. Según las [cuentas de prueba de Checkout Pro](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/test-accounts), el token de prueba puede comenzar con APP_USR igual que el productivo; no inferir entorno por prefijo. Confirmar en el panel que se trata del vendedor de prueba antes de asignar el flag y el ID; comprobar `live_mode === false` y comercio en respuesta. Consulta con URL fija, sin redirects, límite de respuesta y timeout, sin almacenar datos de comprador. Pruebas con transporte simulado. No existe ruta HTTP que invoque el cliente, creación de preferencias ni webhooks activos. La conexión real requiere credenciales de prueba, no enviarlas por chat.
