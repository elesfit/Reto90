# Continuidad del PR #8 — staging e inventario

Base de sesión verificada: `6e9b27baf1b39e39eb41531dcbc49a860f2bb358`, sin despliegue. Se mantiene el calendario comercial: preventa 14/12/2026, general 04/01/2027, reto 01/02/2027, segunda cohorte 10/05/2027, zona Argentina; no editar `main`, Firebase ni Cloudflare productivos.

## Entregables de esta sesión

- `435c557e2658dd9e4c132e824f5bdc214268e56d`: inventario de 7 rutinas, 76 posiciones, 48 etiquetas y 54 demostraciones, 36 IDs del catálogo y 18 extensiones propias; 108 videos planificados. CSV y JSON reproducibles; CI backend [641](https://github.com/elesfit/Reto90/actions/runs/46681084995) y Android [317](https://github.com/elesfit/Reto90/actions/runs/46681084853) aprobadas. No se generaron videos.
- `6d1906782d6d2939400aa3519dd3f74af1055a59`: respaldo semanal explícito staging mediante Worker/Firestore, autorización, revisión condicional, recuperación confirmada, protección de sesión y de datos privados, más cliente de consulta Mercado Pago sandbox de solo lectura, sin checkout ni webhook. CI [643](https://github.com/elesfit/Reto90/actions/runs/46682850537) y [319](https://github.com/elesfit/Reto90/actions/runs/46682850628) aprobadas, incluido smoke de recuperación semanal y emulador. 276 pruebas locales.
- Generadores de paquete Worker y calendario de pruebas independiente, con código fuente comercial intacto, guardas de proyecto/host/entorno, seis namespaces y sin secretos. Paquetes son locales, no despliegue. Revisión local: 182 backend + 98 web/Android = 280 pruebas aprobadas. Emulador adicional comprueba cohorte activa vs prelanzamiento con fechas aisladas. Nueva CI debe confirmar ese caso adicional.
- Fotografías iniciales: validación estructural JPEG y retirada de metadatos antes de almacenar; retirada voluntaria de copia remota por participante autorizado después del comienzo, sin borrar copia local y con revalidación. Tarjeta de privacidad de staging, prueba de navegador y fixtures sintéticos. No es decodificación completa ni reemplaza verificación/retención de R2 real. No se utiliza ninguna fotografía de una persona.

## Intervención estrictamente necesaria para validación real

El preflight real en el entorno disponible devuelve `configurationComplete:false`, `remoteValidated:false`: faltan Firebase staging, API key correspondiente, cuenta de servicio dedicada, seis namespaces distintos y bootstrap admin. No existe conexión habilitada a consolas que permita hacerlo aquí. No usar credenciales reales existentes o enviarlas por chat. Acciones del titular, sin activar facturación automáticamente:

1. Autorizar/crear proyecto Firebase **aislado**, Authentication email/password, Firestore seguro, dominio de prueba autorizado; obtener configuración web pública. Configurar acceso delegado de mínimo privilegio al proyecto staging; registrar secretos directamente en consola.
2. Crear Worker de staging independiente, validar que el dominio API staging y namespaces se separan de producción; revisar y desplegar únicamente paquete staging aprobado. Bucket R2 privado para fotos solo si está autorizado y sin coste no aprobado; validar IAM, restricciones y retención.
3. Configurar escenario de calendario según runbook, las fechas correspondientes de `editions/ELESFIT_90` en staging y la cuenta administrativa ficticia verificada; claim, `adminAccess`, allowlist. Ejecutar toda la matriz con dos usuarios y Android físico.
4. Mercado Pago Developers: confirmar vendedor/comprador de prueba y credenciales de pruebas (no confiar en prefijo). Secretos sólo backend de staging, no habilitar pagos productivos. Validar respuesta de API, preferencias/checkout, firma webhook y almacenamiento idempotente antes de habilitar accesos. El adaptador actual solo consulta y normaliza; no otorga permisos.
5. Revisar seguridad y privacidad real, fotografías, supresión de cuenta, elegibilidad de premios y publicación. Mantener ranking provisional hasta validación independiente de evidencia de pasos/entrenos. No publicar PR #8 ni fusionar PR #7 D1.

Hitos de lanzamiento permanecen **Reto 7/12 (58%) y plataforma 7/20 (35%)**. Los progresos técnicos están probados con datos sintéticos, no servicios reales; no cerrar los hitos de staging, E2E físico ni publicación.
