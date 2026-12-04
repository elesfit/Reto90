# ELESFIT 90 — decisión de autenticación Google sin clave privada

Estado: evaluación técnica documental. No se habilitaron APIs, no se cambiaron permisos IAM y no se crearon credenciales.

## Objetivo

Evitar almacenar una clave privada RSA de cuenta de servicio en Cloudflare Workers, manteniendo la capacidad de:

- firmar Firebase Custom Tokens para `signInWithCustomToken()`;
- obtener credenciales OAuth de corta duración para Firestore REST;
- limitar la identidad privilegiada a una cuenta de servicio dedicada.

## Hechos verificados en documentación oficial

1. Firebase permite crear Custom Tokens firmados localmente con una clave de cuenta de servicio o pedir a Google que firme el JWT mediante IAM Service Account Credentials API. Para la firma remota se requiere `iam.serviceAccounts.signBlob` (y la documentación de Firebase también describe el uso de `signJwt`).
2. Workload Identity Federation permite que workloads externos intercambien credenciales de un proveedor OIDC/SAML compatible por credenciales temporales de Google Cloud, sin distribuir claves de cuenta de servicio.
3. Google recomienda credenciales temporales y federación frente a claves exportables de larga duración.
4. La API `signBlob` firma el payload con una clave administrada por Google, pero requiere que el llamador ya esté autenticado y tenga permiso sobre la cuenta de servicio destino.

Referencias:
- Firebase Custom Tokens: https://firebase.google.com/docs/auth/admin/create-custom-tokens
- Google Workload Identity Federation: https://cloud.google.com/iam/docs/workload-identity-federation
- IAM signBlob: https://cloud.google.com/iam/docs/reference/credentials/rest/v1/projects.serviceAccounts/signBlob
- Google service account credentials: https://cloud.google.com/iam/docs/service-account-creds

## Evaluación para este proyecto

La ruta sin clave sería:

1. El Worker obtiene una credencial OIDC verificable emitida para esa ejecución/entorno.
2. Google STS intercambia esa credencial por una identidad federada.
3. La identidad federada obtiene un access token de corta duración para impersonar una cuenta de servicio dedicada.
4. Esa cuenta de servicio usa Firestore REST y firma el payload de Firebase Custom Token por IAM Credentials API.
5. El Worker no conserva claves privadas exportables.

No se considera implementable todavía porque no se verificó que el entorno Cloudflare Worker de este proyecto exponga un token OIDC de workload con issuer, subject y claims estables que Google pueda validar como proveedor externo. No se debe confundir un token de Cloudflare Access, un token de usuario o un secreto estático con una identidad de workload OIDC.

## Condiciones para aprobar la ruta federada

Antes de escribir el adaptador deben verificarse, sin habilitar nada todavía:

- documentación vigente de Cloudflare sobre identidad OIDC emitida a Workers (issuer, audiencia, claims, rotación y disponibilidad);
- compatibilidad del proveedor OIDC de Google con esos claims y la validación de audiencia;
- restricción del atributo federado a la cuenta/entorno Worker exacto, no a todo el dominio ni a cualquier Worker;
- intercambio STS y su formato exacto desde Workers Web APIs;
- impersonación de una única cuenta de servicio dedicada;
- permisos mínimos separados para Firestore y firma de tokens;
- comportamiento ante expiración, rotación, replay, caída de STS/IAM y caché de tokens.

Si Cloudflare no proporciona esa identidad de workload verificable, la ruta federada se descarta para este runtime; no se debe simular con secretos estáticos y llamarlo WIF.

## Alternativas ordenadas

A. **WIF real desde el Worker**, solo si se verifican los requisitos anteriores. Preferida por evitar claves exportables.

B. **Firmador/servicio privilegiado en entorno administrado por Google**, si se decide mover la firma y/o acceso privilegiado a Cloud Run u otro runtime compatible. Esto puede implicar APIs, facturación y arquitectura adicional; requiere autorización explícita y análisis de costos.

C. **Clave dedicada como último recurso**, guardada exclusivamente como Worker Secret, nunca en Git, HTML, Pages, Firestore, logs ni chat; con permisos mínimos, rotación y revocación documentadas. No crearla ni cargarla hasta aprobación explícita.

## Decisión actual

Mantener el código de firma local como adaptador no activado y documentado, sin secreto configurado. No desplegar rutas, no crear clave, no habilitar IAM API, STS, APIs adicionales, billing ni roles IAM. La arquitectura no se declara lista para producción hasta resolver esta decisión y probarla en un entorno aislado.
