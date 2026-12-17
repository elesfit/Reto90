# W2 · Revisión urgente de límites Firebase

Fecha local 3/12/2026. Base candidata d0872a4. W1 investiga el incidente GitGuardian, historial, credenciales e impacto económico. W2 revisa aplicación y controles. Ninguna clave se imprime ni se modifica. Main 5cab554 no contiene los archivos Firebase examinados; la revisión corresponde a la candidata.

## Resultados

- Configuración pública: mapa/firebase-config.js contiene el identificador web del proyecto elesfit-90; en la candidata siete archivos contienen esa misma clave por configuración, comparaciones defensivas y pruebas. No se identifica como credencial privada de servicio. W1 debe cotejar la alerta y comprobar en consola las restricciones, cuotas, APIs facturables y actividad. Referencia: https://firebase.google.com/docs/projects/api-keys.
- Firestore: reglas versionadas con denegación general, perfil propio acotado, inscripción aprobada y calendario, administrador con claim, correo verificado, perfil activo y registro privado. privateAccounts, usernames, EPS y Awards quedan cerrados al cliente. El catálogo de edición tiene campos públicos explícitos. El progreso de entrenamiento legado permite escritura directa acotada; los perfiles/inscripciones permiten administración directa condicionada. W2 recomienda migrarlos a rutas auditadas antes de eliminar permisos; no se cambia ese contrato en esta emergencia. El Admin SDK/REST con cuenta de servicio requiere IAM mínimo, pues las reglas de cliente no lo limitan. No se ha verificado la versión desplegada.
- Storage: sin reglas versionadas antes de este PR y sin cliente Firebase Storage identificado. Las fotos iniciales usan almacenamiento privado del Worker. Se propone cierre total explícito de Firebase Storage y prueba en emulador. Validar buckets reales, IAM, acceso público y enlaces de descarga existentes con W1 antes de autorizar despliegue.
- Aislamiento: build web verifica host, dominio, bucket y app ID; el backend comprueba que la cuenta de servicio pertenece al proyecto configurado. Se restringe staging al proyecto exacto elesfit-90-staging, sin aceptar otro proyecto no productivo. No se verifica en esta revisión la identidad de las credenciales reales configuradas en Workers.
- Secretos privados: el código usa bindings de servidor para cuenta de servicio y Mercado Pago. No se encontraron archivos de credenciales ni material privado reconocido por el nuevo control en el árbol versionado. Esto no acredita ausencia en historial, artefactos previos, archivos externos o secretos activos. W1 verifica IAM, restricciones y bindings de Cloudflare, Google y Mercado Pago.

## Prevención

CI independiente en push/PR, sin secretos ni permisos de escritura, detecta archivos sensibles, claves Google no revisadas, material de clave privada y patrones de token. Solo permite el identificador público conocido en ubicaciones revisadas. Reporta rutas y categorías, no valores. Es un control complementario de patrones, no reemplaza GitGuardian ni una auditoría de historial. Se añaden exclusiones de Git y bloqueo de archivos sensibles aun no rastreados al generar frontend staging.

## Puertas de integración

W0 revisa PR y habilita el check obligatorio de rama si procede. W1 coteja incidente, restricciones, cuotas, IAM, facturación, versiones desplegadas y bindings mediante acceso autorizado. W2 valida reglas en emulador, después staging separado (con autorización de coordinación). Producción y revocación/rotación permanecen pendientes de autorización explícita. Sin publicación ni consultas activas con la clave detectada.
