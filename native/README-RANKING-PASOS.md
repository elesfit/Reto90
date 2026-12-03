# Ranking diario y contador de pasos en segundo plano

## Ranking real
El servicio está en `backend/ranking/` (Cloudflare Workers + D1). Incluye registro con código de invitación, token por participante, envío de progreso, clasificación, revisión de fotos/medidas por el entrenador y cron diario a las 00:07 de Argentina.

Para activarlo hay que crear la base D1 y desplegar el Worker con las instrucciones de `backend/ranking/README.md`, guardar `RANKING_INVITE_CODE` y `RANKING_ADMIN_KEY` como secretos y poner la URL final en `CONFIG.rankingAPI` de `mapa/index.html`. Hasta entonces la app muestra el estado de conexión pendiente y no inventa puestos.

El cálculo conserva los porcentajes públicos: 40% fotos/medidas (revisión manual), 30% fuerza y 30% cumplimiento. El acceso a puestos oficiales exige 80% de entrenamientos y los cuatro controles. La lista distingue 4.º FINALISTA y 5.º DESTACADO.

## Pasos en segundo plano
La app web/PWA no puede mantener sensores activos cuando el navegador suspende la página. `native/` contiene el contenedor Android Capacitor y el servicio foreground que usa el sensor hardware `TYPE_STEP_COUNTER`, persiste el total diario y mantiene una notificación visible. El servicio sigue mientras la app está minimizada o la pantalla apagada, sujeto a las políticas de batería del fabricante.

El proyecto Android está generado y el código nativo integrado, pero no se pudo compilar en este entorno porque no hay Java/JDK ni Android SDK instalados. Antes de distribuir hay que compilar en Android Studio, probar en varios teléfonos reales y completar el alta/distribución de la app. iOS requiere una implementación nativa diferente.
