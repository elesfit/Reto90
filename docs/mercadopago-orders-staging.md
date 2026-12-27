# Mercado Pago Checkout Pro — Orders en staging

Fecha: 1/12/2026. Worker independiente `elesfit-90-api-staging`, host `api-staging.elesfit.com.ar`; no modificar `elesfit-90-api` ni `api.elesfit.com.ar`. Proyecto Firebase previsto `elesfit-90-staging` (no crear una segunda base productiva). Ningún cobro real.

La [referencia oficial](https://www.mercadopago.com.ar/developers/es/reference/online-payments/checkout-pro-orders/overview) recomienda Orders para nuevas integraciones; Preferences sigue soportada pero queda como legado. Se usa `POST /v1/orders` (online/manual, capture automático asíncrono, idempotencia UUID), `GET /v1/orders/{order_id}` y tópico **Order (Mercado Pago)**. El antiguo adaptador no tiene rutas activas y queda preservado para pruebas históricas. No se utiliza Preferences en el nuevo flujo. El backend exige ID de prueba `ORDTST`, vendedor, aplicación, Argentina/ARS, monto exacto, acreditación confirmada y ausencia de devoluciones/contracargos para otorgar inscripción; si el proveedor devuelve un contrato distinto, se bloquea para revisión. No se toma como verdad el cuerpo del webhook ni la URL de retorno.

## Variables y secretos (Worker staging exclusivamente)

Cloudflare Dashboard → Workers & Pages → `elesfit-90-api-staging` → Settings → Variables and Secrets → Add → tipo **Secret** (no Text) → nombre `MP_SANDBOX_ACCESS_TOKEN` → pegar Access Token de **Prueba** desde Mercado Pago Developers → Tus integraciones → ELESFIT → Credenciales de prueba. Guardar/Deploy únicamente en ese Worker. No pegar en chat, GitHub, frontend ni variables de producción. El prefijo del token no demuestra el ambiente. Confirmar primero vendedor de prueba y aplicación. Añadir del mismo modo `MP_SANDBOX_WEBHOOK_SECRET` (firma secreta de Webhooks de prueba) y `FIREBASE_SERVICE_ACCOUNT_JSON` (cuenta de servicio de staging, no reutilizar producción). No guardar valores ficticios ni imprimir secretos.

| Nombre | Tipo | Valor / operación |
|---|---|---|
| `ELESFIT_ENVIRONMENT` | Text | `staging` |
| `FIREBASE_PROJECT_ID` | Text | `elesfit-90-staging` |
| `FIREBASE_WEB_API_KEY` | Text | clave web pública de ese proyecto aislado |
| `MP_SANDBOX_MERCHANT_ID` | Text | ID vendedor de prueba |
| `MP_SANDBOX_APPLICATION_ID` | Text | ID de aplicación ELESFIT |
| `MP_SANDBOX_AMOUNT_MINOR` | Text | monto ficticio en centavos, `10000` = ARS 100 |
| `MP_SANDBOX_GROUP_ID` | Text | `ene27` (ID histórico) |
| `MP_SANDBOX_ENABLED`, `MP_SANDBOX_CREDENTIALS_CONFIRMED`, `MP_SANDBOX_AUTO_ENROLL` | Text | `false` hasta validar configuración; habilitar primero consulta/creación de prueba, luego autoinscripción sandbox solo tras prueba verificada |

## Webhook

En ELESFIT → Webhooks → Configurar notificaciones → selector **Prueba**; URL `https://api-staging.elesfit.com.ar/v1/payments/mercadopago/orders/webhook`, seleccionar **Order (Mercado Pago)** y guardar. Copiar firma secreta al Worker, no a chat. No editar el selector Producción. [Documentación oficial](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications). El receptor valida firma HMAC, ID de order y timestamp, y consulta API oficial; acusa recibo solo tras commit Firestore o duplicado confirmado. Política de ventana de 5 minutos provisional: si la entrega es antigua o falla, reconciliar desde la sesión autenticada. No habilitar hasta crear el proyecto de staging y comprobar eventos reales de prueba.

## Rutas

`GET /health` indica estado sin exponer valores. `POST /v1/reto90/payment/order` con Firebase ID token y `{}` crea un único intento durable por UID/edición; ningún precio/UID/orden se acepta del cliente. `GET /v1/reto90/payment/order` recupera estado propio; `POST /v1/reto90/payment/order/reconcile` con `{}` reconsulta el recurso remoto del mismo UID. `POST /v1/payments/mercadopago/orders/webhook` servidor a servidor, no requiere Origin de navegador y sí firma. Los pagos/órdenes/auditoría se guardan en `sandboxOrders`, `sandboxPaymentAttempts` y `sandboxPaymentAudit` (privados por reglas deny-all). Pago inequívocamente acreditado permite transición condicional del enrollment pendiente solo si `MP_SANDBOX_AUTO_ENROLL=true`, con auditoría y revisión de cuenta activa; devolución o disputa revoca solo un permiso originado por esa orden. No cambia otras inscripciones. Sin nueva orden tras fallo: requiere reconciliación explícita para evitar múltiples cargos. Tests con transporte/Firestore sintéticos; falta activar y probar infraestructura real.

El panel de la rama añade una tarjeta de inscripción de prueba únicamente cuando el proyecto es `elesfit-90-staging`, la API apunta al host staging y la inscripción está pendiente. El participante crea/recupera su orden y abre explícitamente el checkout; al volver verifica mediante el servidor. Nunca decide inscripción a partir de parámetros de retorno. No configurar rutas en producción, ni reutilizar secretos, ni habilitar facturación. El front de staging aún requiere publicarse en la ruta aislada y configurarse Firebase; no hay botón de pago en producción.
