# Continuidad aplicación integral — 1/12/2026

## Punto de partida verificado

- PR #8 borrador, rama `auth-access-control`, base recuperada `5990e3ded92ca42854baad993063b97c387b7438`. No publicar ni fusionar con main hasta validar staging.
- Main recuperada `c0da83968fb5fd24698279069c3ab74b3bf46592`: 10 commits exclusivos de main, 645 de la rama de app. Coordinar integración posterior con auditoría visual; no sobrescribir esos cambios.
- Rama comercial `commercial-staging-dec01` en `2fa71383a9041eb813a61d1f6796f2a5776a6279` (capacidad sandbox). No modificarla desde este proyecto.
- La edición inicial comienza el 1/2/2027 y la segunda el 10/5/2027; los IDs históricos se conservan. Referencia: PR #8, actualización calendario. Las fechas antiguas en documentos históricos no son vigentes.

## Estado y verificación

| Área | Evidencia y pendiente |
|---|---|
| Cuenta y permisos | Flujos implementados en rama; pendiente Firebase staging/E2E con correo, cuentas ficticias y aprobación. |
| Perfil y fotos | Control inicial, persistencia local y prototipo privado staging; faltan retención/supresión real y pruebas remotas. |
| Mapa y entrenamientos | Calendario y rutinas existentes, inventario reproducible: 76 posiciones, 54 demostraciones, 108 archivos hombre/mujer planificados; falta aprobación y enlace de videos. |
| Ranking | Provisional, revisión administrativa; no habilitar premios sin cerrar antifraude y requisitos acordados. |
| Pasos | Sensor Android nativo implementado y APK compilado; falta dispositivo físico. No afirmar que Apple Health o Health Connect estén integrados. |
| Panel | Administración y auditoría implementadas, pendientes pruebas reales y revisión final. |
| Comercial | Worker staging ya creado según PR #8; mantener integración comercial independiente. No activar cobros ni permisos por retorno del checkout. |

Pruebas locales en esta sesión: 193 backend, 99 web/nativo, inventario exacto y sintaxis del smoke corregida. CI Android #46689060980 aprobada. CI backend #46689060776 falló en el smoke por una llave sobrante en el fixture sintético de Orders; corregida sin cambiar código de pagos. Se añade verificación temprana de sintaxis para evitar gastar minutos de CI en un archivo inválido. El navegador local no dispone de ejecutable Chromium funcional; la nueva ejecución CI debe verificar el flujo completo antes de cerrar el fallo.

## Hitos de lanzamiento

Conservar 7/12 (58%) del Reto y 7/20 (35%) de la plataforma integral según `docs/hoja-de-ruta-maestra-elesfit.md`. No sumar hitos por repetir pruebas. No hay publicación de esta rama.

Prioridad: configurar Firebase staging aislado y conectar Worker existente, publicar exclusivamente frontend staging; ejecutar E2E ficticio, probar sensor Android físico, completar privacidad/retención y revisión de ranking. Mantener la rama de este trabajo separada y el PR #8 en borrador. No copiar datos ni credenciales de producción, no contratar servicios pagos.
