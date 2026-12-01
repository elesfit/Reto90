# Comercial Reto90 — checkpoint 01/12/2026

Base PR #8 `5990e3ded92ca42854baad993063b97c387b7438`. Rama independiente `commercial-staging-dec01`; no desplegar desde esta rama hasta revisar integración con Firebase/app. Android CI 325 aprobado; backend 653 falló en smoke navegador, unitarias y reglas aprobadas. No modificar PR #8 de otros equipos.

Cloudflare: confirmado por metadatos que `MP_SANDBOX_ACCESS_TOKEN` es `secret_text`; no se leyó su valor. No están configurados `MP_SANDBOX_WEBHOOK_SECRET`, `MP_SANDBOX_MERCHANT_ID`, `MP_SANDBOX_APPLICATION_ID`, `FIREBASE_WEB_API_KEY` y `FIREBASE_SERVICE_ACCOUNT_JSON`; flags de pago, confirmación y aprobación siguen false. No se envió POST a Mercado Pago: falta validar identidad del vendedor y credenciales con el entorno de prueba. No saltar las guardas para forzar una orden. Documentación oficial: [Orders](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/create-order), [notificaciones](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications), [comparativa Preferences](https://www.mercadopago.com.ar/developers/es/reference/online-payments/checkout-pro-orders/overview). La firma aparece al guardar configuración de webhook; no está demostrado que crear una order desbloquee el indicador del panel.

Precios y calendario coinciden con landing: fundadores exclusivos lista de espera 14 dic–3 ene ARS 30.000; general 4–31 ene ARS 39.000; comienzo 1 feb 2027 00:00 Argentina. Cupos 30+70=100 según directiva del titular; la landing no prueba un contador backend. No cambiar enlaces comerciales existentes. Son un canal distinto: NO activar checkout integrado hasta reconciliar compras/reservas de esos enlaces para prevenir sobreventa.

## Contrato comercial para app/Firebase

Política pura `commercial-capacity.js`: precio server-side en centavos, elegibilidad fundador exclusivamente verificada por servidor (no aceptar dato cliente); sin transferencia automática de cupos sobrantes. Funciones todavía no conectadas a ventas reales. Sandbox usa importe ficticio existente y categoría de prueba `MP_SANDBOX_CAPACITY_TIER` explícita. Un documento privado `sandboxCommercialCapacity/ELESFIT_90` con cuatro contadores enteros (`founderHeld`, `founderSold`, `normalHeld`, `normalSold`) inicializados a cero solo en staging vacío. Revisión Firestore CAS: la reserva, orden y tentativa por UID se crean en un commit; acreditación cambia hold a sold en commit con inscripción (si autorizada) y auditoría. Un contador ausente o lleno bloquea antes de contactar al proveedor. No liberar por reloj o respuesta ambigua; cancelaciones/devoluciones requieren reconciliación verificada y revisión manual hasta formalizar contrato de terminalidad. No migrar órdenes existentes automáticamente. No se activó ninguna bandera ni desplegó esta rama.

## Checklist antes de producción

- Firebase staging independiente y admin autorizado; validar reglas y concurrencia con dos cuentas ficticias, no usar producción.
- Identificar merchant/app de prueba, confirmar credenciales, crear orden sandbox y comprar únicamente con instrumento ficticio; verificar firma y webhook, reintentos y reconciliación.
- Validar todos los estados de Orders, cancelaciones, expiraciones, devoluciones y liberación segura; no liberar cupo pendiente/ambiguo. Revisar idempotencia global y estados terminales.
- Confirmar cupos e importación de ventas externas, elegibilidad lista de espera e inventario. Panel comercial privado con auditoría y revisión de excepciones.
- Aprobar revisión de seguridad, CI navegador, pruebas sandbox extremo a extremo, cumplimiento de canal y autorización expresa de publicación. Nunca activar producción automáticamente.
