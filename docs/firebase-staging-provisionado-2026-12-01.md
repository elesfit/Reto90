# Firebase staging — aprovisionamiento verificado (1/12/2026)

Con acceso autorizado por el titular, se creó y verificó el proyecto independiente `elesfit-90-staging` (plan Spark, USD 0/mes). Producción `elesfit-90` no se modificó. No se activó facturación, Gemini, Analytics, Hosting ni planes adicionales.

- App web registrada: `ELESFIT-90-STAGING-WEB`.
- Authentication inicializado; proveedor email/contraseña habilitado. Dominio autorizado adicional: `elesfit.com.ar`.
- Firestore Standard `(default)`, región `southamerica-west1` (Santiago), creado vacío con reglas `allow read, write: if false`. No se publicaron reglas de app ni se importaron datos reales.
- `scripts/build-staging.mjs` generó localmente el frontend con la configuración pública del SDK de staging y `https://api-staging.elesfit.com.ar`; se verificó el identificador del proyecto y el host. No se publicó el bundle, ni se añadieron valores de configuración al repositorio.
- CI Backend [46760189466](https://github.com/elesfit/Reto90/actions/runs/46760189466): todas las etapas aprobadas, incluyendo emulador Firestore y smoke de navegador. PR #13 continúa en borrador, separado de comercial y producción.

## Siguientes pasos

1. Revisar y autorizar una identidad de servicio dedicada exclusivamente a staging con permisos mínimos para Auth y Firestore, nunca Owner/Editor; conectar su credencial al secreto del Worker staging por un canal seguro. No pegar claves privadas en chat/repositorio/logs. No activar pagos ni autoinscripción.
2. Aplicar reglas probadas del repositorio únicamente al proyecto staging, coordinar los cambios comerciales y verificar los seis bindings independientes del Worker.
3. Publicar frontend staging en ruta separada, luego E2E con identidades ficticias, prueba física Android y revisión de privacidad/retención/ranking.

El hito de staging integral aún no está cerrado; conservar 7/12 (58%) hasta probar la integración de extremo a extremo. No confundir la creación del proyecto con una conexión funcional servidor/cliente.
