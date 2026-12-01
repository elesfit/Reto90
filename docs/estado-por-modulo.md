# Matriz de avance por módulo ELESFIT

Fecha de auditoría: 1/12/2026. Base remota anterior `19bc105ae7f4ccbecd3bb44f77276c2c884262cd`: CI Backend #46598998169 y Android #46598998216 aprobadas. PR #8 sigue en borrador; PR #7 D1 no fusionar. Los porcentajes siguientes cuentan los entregables explícitos de cada módulo, no horas, líneas, estimación ni porcentaje de producción. Desarrollo = implementación comprobable en rama; prueba = CI anterior o evidencia automatizada identificada, no sesión con servicios reales. Publicación = nueva entrega del PR #8 en producción; la versión pública anterior del mapa no se contabiliza como nueva entrega. Las composiciones definitivas siguen pendientes.

Clave: **P** probado previamente; **D** desarrollado, CI nueva pendiente; **—** pendiente. Un elemento P cuenta como desarrollado y probado. No hay entregable nuevo publicado.

| Módulo | Criterios de aceptación y estado | Desarrollado | Probado | Publicado PR #8 |
|---|---|---:|---:|---:|
| 1 · Acceso y bienvenida | Cuenta/login/registro P; recuperación/verificación P; sesión/autorización P; base visual reutilizable P; composición final —; legal aprobada y E2E staging — | 4/6 (67%) | 4/6 (67%) | 0/6 (0%) |
| 2 · Panel principal | Cuatro tarjetas P; permisos y bloqueo modular P; componentes visuales reutilizables P; composición final —; permisos reales staging — | 3/5 (60%) | 3/5 (60%) | 0/5 (0%) |
| 3 · Reto 90 | Mapa/rutinas P; calendario/desbloqueo P; inscripción/autorización P; contador nativo/contrato P; ranking provisional y revisión P; formulario y medidas P; fotos privadas prototipo P; almacenamiento local/restore + respaldo semanal staging P; E2E real y dispositivo —; antifraude final/retención — | 8/10 (80%) | 8/10 (80%) | 0/10 (0%) |
| 4 · Entrenamientos/ejercicios | Rutinas grupales/registro de series P; biblioteca anatómica, catálogo de 1.324 IDs e inventario exacto de 76 posiciones P; biblioteca de videos completa —; editor/plantillas personalizadas —; historial completo cruzado entre dispositivos — (respaldo semanal parcial en pruebas) | 2/5 (40%) | 2/5 (40%) | 0/5 (0%) |
| 5 · Asesorías | Tarjeta bloqueada P; planes/precios/duración —; contratación y formulario —; planificación humana/publicación —; seguimiento/comunicación — | 1/5 (20%) | 1/5 (20%) | 0/5 (0%) |
| 6 · Recetario y tienda | Ficha informativa 80 recetas P; tienda bloqueada P; biblioteca/entitlement verificado Hotmart —; compra conforme al canal —; catálogo/carrito/stock/envíos — | 2/5 (40%) | 2/5 (40%) | 0/5 (0%) |
| 7 · Panel privado entrenador | Acceso admin y restricciones P; inscripciones/suspensiones P; estado de edición P; verificación/auditoría ranking P; consulta controles y fotos P; base visual D; notificaciones/gestión de planes —; finanzas y productos — | 6/8 (75%) | 5/8 (63%) | 0/8 (0%) |

Los hitos de lanzamiento previamente acordados son aparte: **Reto 7/12 (58%)**, **Plataforma 7/20 (35%)**. El módulo 3 tiene 80% de componentes técnicos en esta matriz, pero el 58% de hitos de lanzamiento sigue siendo la cifra adecuada para la preparación real. No sumar ni promediar los denominadores. El uso público de la rama nueva sigue bloqueado hasta staging y revisión.

## Bloqueos prioritarios verificables

1. Staging real aislado: el preflight local es útil y CI aprobada, pero no hay valores/bindings reales en el entorno disponible. No copiar credenciales/usuarios productivos. Requiere Firebase y Cloudflare staging autorizados; si R2 implica facturación, autorización explícita.
2. E2E de cuentas ficticias, correo, aprobación, inicio automático, fotos/medidas, ranking, revocaciones y Android físico. APK/AAB de staging compilados, no demuestra sensor real.
3. Finalizar privacidad/retención/supresión y reglas de premio. Verificación manual de cumplimiento dentro del calendario existe, todavía no es evidencia independiente de actividad; nunca activar premios oficiales automáticamente.
4. Pagos: adaptar inicialmente Mercado Pago Checkout Pro en pruebas, sin credenciales ni rutas activas en producción. Mantener aprobación manual actual; no habilitar por retorno de navegador. PayPal y Hotmart futuros; Google Play sujeto a políticas del canal.
5. Notificaciones y sincronización completa posteriores, sin inventar resultados. Finalización legal y revisión de publicación son autorizaciones del titular.
