# W2 · preparación coordinada de QA E01

## Una revisión, seis componentes

El único código candidato es el PR #74, `0e722641efc42f64810a38fe8423ac68c101c686`, árbol `ee5742e4e1a566c9fa4ea1427c2c94ba06135bfd`. Esta rama añade herramientas y documentación de ensayo, no cambios funcionales ni visuales. No fusionar ni desplegar.

| Componente | Preparación y verificación |
|---|---|
| Frontend | Generador de #74, proyecto exacto staging, host API staging, caché aislada, calendario 21/12 y 22/3, sin laboratorio ni tests públicos. |
| Worker | Mismo SHA, host/proyecto/clave web coincidentes, seis limitadores distintos, principal dedicado fijado antes de OAuth. |
| Firebase | Firestore con calendario de ensayo y Storage cerrado. Ambas reglas empaquetadas. Emuladores aprobados por CI #74. |
| Cupos | `scripts/init-staging-manual-capacity.mjs`. Crea únicamente si falta; valida y preserva el contador existente y su revisión. No ejecutar todavía. |
| Comunidad y arrepentimiento | Rutas, moderación y formulario/bandeja incluidos. Formulario habilitable por opt-in de ensayo; la solicitud confirmada se persiste, sin reintegro automático. Comunidad de staging, purga automática y cron apagados. |
| Android | APK autenticada artefacto 17085374553 del SHA exacto. `com.elesfit.reto90.staging`, ELESFIT QA, URL staging, cleartext=false. SHA256 ZIP `a66ce042e37980aa37728e9e8ce90ed0afabc8064fb639b14b44c0a482e50243`, APK `8b28e8bb5448b5938c80dd9d4ac276435c7c7da418f8c6db2d5fbe1cc28d5b47`. No es la demo ni contiene el frontend remoto nuevo. |

## Repetir el ensayo

Descargar el ZIP de APK del [run 49989056719](https://github.com/elesfit/Reto90/actions/runs/49989056719). Desde esta rama ejecutar:

```sh
node scripts/prepare-qa-release-dec17.mjs /ruta/ELESFIT_QA_0e72264.zip /ruta/nueva/rehearsal
```

El script extrae exclusivamente el árbol Git exacto, genera ambos paquetes con parámetros **sintéticos**, verifica calendarios, flags, rutas, APK y hashes SHA256 por archivo. No acepta secretos ni contacta proveedores. Resultado `RELEASE-MANIFEST.json`, 753 archivos de ensayo. No publicar el paquete: contiene una clave web inválida, namespaces ficticios y el manifiesto Wrangler se renombra a `wrangler.REHEARSAL.json`. La operación de contador se incluye para revisión, no para ejecución. La página raíz indica ensayo local. Para una publicación real, reconstruir desde el mismo SHA con los valores autorizados de staging por los generadores existentes de #74; conservar el manifiesto de hashes del resultado real sin registrar secretos. La configuración real debe coincidir con el Worker y Firebase staging, no con las del ensayo.

Pruebas locales: 277/277 backend, 167/167 mapa, 11/11 nativas/credenciales, 80/80 EPS (hay solapamientos), inventario y entrega frontend aislada correctos, cero hallazgos del scanner. CI #74: Backend/emulador/navegador 49989056699, Credential/Storage 49989056713, Preview 49989056784, Android 49989056719, todos SUCCESS. Las pruebas remotas de cuenta/Android físico no se sustituyen con esta evidencia.

## Recuperación e aislamiento

- Cloudflare, consulta real de solo lectura: deployment activo `b51fbb69-d76e-4d27-9ca7-b5f5833d5139`, versión `04b94d0f-014d-4cf4-a618-6d4a7741d0ba` al 100%, posterior al cambio controlado realizado por el titular. Proyecto staging exacto, seis limitadores únicos, MP y fotos privadas apagados, sincronizaciones inicial/semanal encendidas. Secretos observados por nombre, valores no leídos.
- Usar la versión **posterior a la rotación** como punto de recuperación del Worker de esta futura intervención. La versión anterior `6b2c3647-0e1f-46e1-b6ab-6529fca3d722` permanece como referencia histórica de la rotación, no como recuperación automática. No revocar la clave anterior ni cambiar permisos.
- Frontend: `elesfit/Reto90-staging` main `866c805ffd3e0e4811b4ec7f58cb11a3bc18f355` conserva workflow sin calendario. PR #1 `90e4cabce96f40d6ae096318bfde1fbf1137080d` agrega parámetros, sigue abierto. La última revisión de fuente observada por W0 fue fc2bf09, pero falta acreditar su publicación efectiva y preservar un artefacto recuperable con configuración anterior. El SHA del workflow no prueba el SHA del frontend desplegado.
- Reglas: falta preservar versiones activas previas de Firestore y Storage y acreditar acceso para restaurarlas. No asumir que las reglas de la rama coinciden con las publicadas.
- Datos: titular confirma cuentas ficticias; cupos actuales todavía no leídos. Verificar antes de inicializar, comparar estado antes/después con registros autorizados, no reiniciar ni borrar.
- Principal: W0 registró roles visibles y sustitución controlada del secreto solo staging; falta probar autenticación/lectura real mediante cuenta ficticia y corroborar identidad efectiva del principal fijado, ausencia de acceso cruzado y consumo/restricciones de la credencial #42. No se debe obtener JSON ni claves por chat. La consulta de settings no demuestra OAuth.

## Coordinación W0: mantener gate cerrado

1. W0 confirma prueba de login/lectura con cuenta ficticia contra el entorno actualmente activo y evidencia saneada de IAM y credencial. El diagnóstico aislado previo no pudo heredar el secreto. No repetir sin mecanismo autorizado.
2. W0/W2 preservan recuperación exacta del frontend, Worker y reglas activas; acreditan permisos para restablecerlos. Guardar únicamente configuración saneada y hashes de artefactos.
3. Con autorización de despliegue posterior al cierre del gate, preparar valores reales únicamente para staging. Comparar manifiestos, los seis bindings y las fechas con #74. Revisar forma de mantener los secretos y demás bindings al subir la versión Worker (no sobreescribirlos con fixtures).
4. Publicar Worker y reglas staging y luego frontend de la misma revisión durante la ventana coordinada. El workflow del repositorio staging necesita estar autorizado y soportar fechas. No se fusiona ni ejecuta ahora. Comprobar salud, login, admin y contador sin reset antes de abrir los flujos.
5. Ejecutar pruebas reales de W1 (reserva, lleno, liberación, aprobación, retiro), comunidad y formulario con identidades sintéticas, luego Android físico (pasos en segundo plano, permisos, cambio de día/cuenta, animaciones y navegación). Si falla, detener escrituras y recuperar las versiones previas de staging; verificar funcionamiento. No revertir datos con borrados. E02, cobros reales, cron, purga y fotos privadas R2 continúan apagados.

**Estado: artefactos locales coherentes y CI aprobada. Gate de seguridad cerrado. Ningún despliegue, fusión, modificación de secretos, reglas, contador o producción.**
