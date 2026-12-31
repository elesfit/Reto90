# Calendario y salida · 31/12/2026

Fechas confirmadas por Leandro el 31/12: **beta desde el 11/1** y **acceso de los demás el 1/2**. Los pasos son propuesta de Claude; cada publicación necesita su OK.

| Fecha | Qué pasa | Qué hace falta |
| --- | --- | --- |
| Hasta el 4/1 | Página de venta y textos legales | Revisión legal, domicilio comercial y OK. La venta va por WhatsApp: no usa el servidor |
| 5/1 | Abren las ventas (preventa) | Página de venta publicada |
| 6 al 10/1 | Preparar la beta | Clave de Android, instalador «ELESFIT Beta», calendario de prueba 11/1 y 12/4 en la web y el servidor de prueba, lista de testers |
| 11/1 | Arranca la beta | Entorno de prueba, separado del oficial |
| 11 al 24/1 | Correcciones de la beta | — |
| 20 al 25/1 | Servidor oficial | Claves en Cloudflare y Firebase, reglas de datos, contador de cupos, copia de seguridad, prueba de punta a punta |
| 25 al 29/1 | App oficial y altas de compradores | Publicar la app, instalador oficial, prender funciones una por una |
| 1/2 | Empieza el reto | — |

**Cambio propuesto:** publicar la app oficial después de la beta y no el 3/1. Mientras tanto, quien compra queda anotado por WhatsApp y crea su cuenta entre el 25 y el 31/1.

## Preparado hoy

- **Android** (`native/scripts/firma.sh`, `android-build.yml`): compila, firma y verifica. Ensayo con clave descartable en verde: corrida 53007541821, 3,2 MB. Falta el secreto `ELESFIT_ANDROID_CLAVE` y crear la clave definitiva, una sola vez.
- **Dentro de la app:** permiso de vibración, número de versión que sube y aviso de instalador nuevo (apagado: `MINIMA = 0`). Quien se registró con Google lee cómo entrar con su usuario.
- **Servidor oficial** (`scripts/build-worker-production.mjs`, `docs/deploy-production-worker.yml`): arma el paquete con todo apagado y rechaza datos de prueba. El proceso de publicación es un borrador inactivo. Hoy `elesfit-90-api` está vacío: sin claves ni límites (consulta de solo lectura en Cloudflare).

## Falta

- Contador de cupos oficial: `manual-capacity-init.js` solo permite el entorno de prueba.
- Publicar reglas e índices de Firebase del proyecto oficial y revisar sus permisos.
- Copia de seguridad y prueba de restauración.
- Probar el instalador en un celular real: ingreso, pasos, fotos, vibración y sonido.
