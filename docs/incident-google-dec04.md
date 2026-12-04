# Alerta de Google del 4 de diciembre de 2026

Abierta. La captura de GitGuardian indica envío a las 02:04:03 UTC. Esa hora no determina la primera exposición. Faltan ruta y revisión de la ocurrencia. No publicar valores, capturas sin censurar, enlaces privados ni datos de consumo.

## Evidencia y límites

- En la candidata d0872a4, mapa/firebase-config.js contiene configuración de cliente web introducida en 1fc3429. La consumen la aplicación y la interfaz administrativa. Esa ruta está ausente en main 5cab554. Es una coincidencia posible. Esto no descarta otras copias ni identifica por sí solo el hallazgo.
- Una clave estándar de cliente Firebase identifica el proyecto. Por sí sola no otorga permisos de administrador. La identidad, las reglas y las autorizaciones del servidor siguen siendo necesarias. Una clave reutilizada con APIs facturables o asociada a una identidad requiere evaluación separada.
- Google Cloud y Firebase. El backend distingue configuración web y cuenta de servicio. No se verificaron IAM efectivo, restricciones de aplicación/API, asociación de identidad, reglas desplegadas, cuotas, registros ni facturación. Sin conclusión sobre uso indebido.
- Cloudflare. Consulta de solo lectura de nombres de secretos de ambos Workers. Resultados operativos reservados para el titular. Esto no certifica variables ordinarias, otras versiones, permisos de tokens, logs ni otros servicios.
- Mercado Pago. El código separa token de prueba y firma de webhook. W2 debe confirmar el mecanismo efectivo en privado antes de habilitar ese flujo. Sin verificación de permisos del proveedor ni operaciones reales.
- Alcance limitado a configuración, historial del archivo y metadatos indicados. No es una certificación de todo el historial, artefactos ni consolas.

## Coordinación urgente

1. W2 y titular deben cotejar en privado la ocurrencia exacta con el inventario de claves. Registrar solamente clasificación, revisión, entorno y resultado. Mantener abierta si hay dudas. Si es privada, hay consumo anómalo o permisos inesperados, escalar inmediatamente al titular para contención y rotación autorizada con reemplazo, pruebas y reversión.
2. W2 debe verificar servicios permitidos, restricciones por cliente, identidad asociada e IAM mínimo. Separar proyectos y claves por entorno y plataforma. Validar compatibilidad web, Android y servidor en staging antes de restringir. Revisar reglas desplegadas, Auth, cuotas y compatibilidad con App Check.
3. Titular debe revisar uso por API y credencial donde esté disponible, altas de Auth, SMS si corresponde, errores, cuotas y costos por servicio desde la primera exposición conocida, comparando con el período anterior. Configurar alertas y límites donde existan. Un presupuesto no corta el gasto.
4. Confirmar secretos de servidor en almacenes protegidos, permisos mínimos de despliegue, separación prueba/producción, firma de notificaciones y ausencia de valores en logs, paquetes y artefactos. Revisar historial con detección administrada y activar protección de pushes donde esté disponible. Evitar excepciones globales para claves Google.
5. W0 registra evidencia saneada. Cierre solo tras identificar la ocurrencia, revisar restricciones y consumo y documentar la decisión del titular. Sin revocación, cambios de producción ni reescritura de historial.

El cambio preventivo de gitignore cubre nombres frecuentes de archivos locales. No protege archivos ya rastreados ni reemplaza la detección de secretos.
