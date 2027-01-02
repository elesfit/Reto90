# Estudio 4.6 · Pruebas en staging

La integración se genera sobre la copia temporal del mapa de la rama de Estudio. En el repositorio, mapa y el editor independiente 4.3 se mantienen sin cambios. No aplicar el parche local a mano antes de compilar.

## Compilar y comprobar

Con el entorno habitual del empaquetador de staging y sus variables de Firebase, usar Node 24 y Git desde la raíz.

```sh
node --test estudio/tests/datos.mjs estudio/tests/sesion.mjs estudio/tests/staging.mjs
ELESFIT_ENVIRONMENT=staging ELESFIT_ESTUDIO_STAGING=1 node scripts/build-staging.mjs
```

El indicador es opcional. Al omitirlo se obtiene la compilación anterior. El proceso verifica la copia del mapa y las sumas de los recursos. Solo se incluyen el HTML y cuatro módulos de ejecución bajo /estudio/. Conservar esa carpeta junto a /mapa/ en la misma raíz del paquete. No incluir las pruebas ni los archivos de ejemplo en un despliegue. Si se utiliza una versión distinta de mapa, revisar cambios y repetir las verificaciones de compatibilidad antes de actualizar las huellas.

El calendario se toma del empaquetador. En pruebas con fechas desplazadas, la fecha de corte EPS sigue el calendario seleccionado y se omiten las muestras de premios. Se rechaza la beta anticipada. Verificar coincidencia entre frontend, Worker y reglas. No cambiar permisos o reloj del teléfono para sortear la fecha de inicio.

## Ensayo sin cuentas

En una copia desechable local del resultado con calendario E01 ordinario, copiar estudio/tests/compositor.html a la raíz de esa copia y servirla en 127.0.0.1. Abrir /compositor.html. La prueba importa el compositor de Reto90, simula los datos y consultas de acceso, intercepta la descarga, decodifica el PNG y comprueba que al cerrar no se entregue un segundo archivo. No autentica una cuenta ni instala un APK.

## Verificación remota pendiente

1. Confirmar el SHA del frontend de staging, el origen autorizado y la distribución QA. Comprobar que la app sirve /estudio/ y admite el marco del mismo origen. Mantener los permisos CORS actuales.
2. Usar una cuenta de prueba aprobada para el grupo ene27, con la ventana de escritura activa en el servidor. En Compartir, abrir «ELESFIT Estudio · Guardar diseño». Verificar datos, descarga y cancelación al salir.
3. Confirmar rechazo antes del inicio, tras el retiro y al cambiar de cuenta. Probar también la revocación del consentimiento del ranking.
4. Verificar getPrivateEps antes de habilitar las muestras de MONOLITO. El código del Worker solo incluye la proyección cuando está activada la vista previa y hay concesiones disponibles. No deducir premios del ranking.
5. Probar el dispositivo Android y el guardado efectivo. El selector integrado exporta PNG. El ensayo de video pertenece al editor independiente.

Para volver a la versión previa, reconstruir sin ELESFIT_ESTUDIO_STAGING o restaurar el paquete de staging anterior. No se requieren cambios de datos ni del Worker.
