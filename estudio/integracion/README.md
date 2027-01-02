# Integración de prueba con Reto90 · E01

El módulo prepara un PNG en memoria a partir de las funciones del compositor de la rama 50998cd. No inicia sesión, consulta Firebase, publica, escribe en la cuenta ni concede premios. No se carga desde la aplicación activa. El HTML 4.3 abierto directamente conserva sus controles manuales.

## Prueba reproducible

Desde estudio, ejecutar `node --test tests/datos.mjs` con Node 24. Servir la carpeta con `python3 -m http.server 8080 --bind 127.0.0.1` y abrir [la prueba](http://127.0.0.1:8080/tests/integracion.html). Usa datos ficticios y la foto deportiva de prueba incluida. Comprobar 54 PNG y el descarte de solicitudes vencidas. La tabla de hashes registra la tanda revisada en Qt WebEngine. El rasterizado puede variar entre navegadores.

## Límite entre la aplicación y el editor

La aplicación anfitriona debe proporcionar callbacks síncronos vinculados al usuario y edición capturados al abrir el compositor. `active()` debe devolver falso al cambiar la sesión, cerrar el diálogo o cambiar de edición. `eligible()` debe comprobar que la participación sigue habilitada y no hay retiro ni bloqueo. Son parámetros del adaptador, no funciones de autorización implementadas por el HTML. El servidor mantiene la decisión final para cualquier publicación. No entregar tokens ni el objeto de cuenta al editor.

Ejemplo para una integración futura dentro del anfitrión, una vez validada la sesión. Ajustar la ruta al punto de entrada real.

```js
import { preparar } from './integracion/datos.js';
import { generarPNG } from './integracion/puente.js';
const ctx = {edition:'E01', type:'entreno', make:datosEntreno(n,i),
  active:sesionCapturadaSigueVigente, eligible:participacionHabilitada};
const opciones = Object.keys(preparar(ctx) ?? {});
const png = opciones.includes('S01')
  ? await generarPNG(ctx,'S01',1920,{signal:controller.signal}) : null;
```

Los callbacks se consultan antes y después del render. El anfitrión debe invalidar el contexto anterior y cancelar controller al cerrarse. Si el resultado es null, descartar la vista previa y conservar el flujo de la app. El marco de mismo origen dura una exportación. Tiene un límite de 20 segundos. El primer uso carga el HTML completo, de unos 10 MB. Para Android falta medir memoria, latencia y compatibilidad de marcos antes de habilitarlo. No precargarlo con la app.

| Plantillas | Origen y condiciones |
| --- | --- |
| P01 | readRecord obtenido de esRecord e historial en una serie finalizada y nombre del ejercicio. No se copia la carga. |
| P02, S01, F03 | datosEntreno con kilos desactivados. Sin minutos, solo S01 con series. |
| P03 | shareFase con phase y won corroborados por el cierre de fase. |
| S02, C02 | datosProgreso.dia dentro de 1 a 90. Sin fase deducida de un recurso gráfico. |
| S03 | datosProgreso para ubicar el día y leerSemana(n).p para los pasos diarios. No se usan pasos acumulados. |
| R01 | datosRacha.st positivo y no mayor que el día del reto. |
| R02, C01 | datosSemana con piloto activo. El calendario requiere fechas inequívocas, descansos y consistencia con las tres sesiones del plan. Si hay extras o movimientos ambiguos se omite R02. En C01 se conservan duraciones parciales y el sábado cierra la semana 13. |
| R03 | Frase y expresión elegidas explícitamente por la persona. |
| M01, M03 | Proyección monolito-relieve-v1 no oficial, completa, sin puntos extra. Solo insignias earned. FINISHER requiere su propia insignia. Siempre se identifican como muestras. |
| M02, C03 | getEpsRanking provisional con consentimiento, una sola fila me y throughDay. El acumulado proviene de la fila propia. Se omiten mine.today y mine.week. Sin desglose acumulado verificado. |
| F01, F02 | Foto Blob seleccionada con consentimiento. F01 usa duración y series de datosEntreno, grupo y lado elegidos. F02 toma el mensaje de la persona. |

## Piloto local con sesión · 4.5

En una copia temporal del repositorio, desde la raíz, ejecutar `git apply --check estudio/integracion/mapa-local.patch`. Si coincide con la base, aplicar con `git apply estudio/integracion/mapa-local.patch`. Se verificó sobre los archivos de mapa en a875f04. Para deshacer ejecutar `git apply -R estudio/integracion/mapa-local.patch`. No incorporar el parche al despliegue.

El selector se agrega al compositor en localhost con `?plantillas=1` y Firebase elesfit-90-staging. Requiere la sesión normal del mapa, grupo ene27, permiso de escritura durante E01 y sin beta. No adelantar el reloj ni cambiar autorizaciones. Entrenamiento abre S01, P02 y F03, progreso abre S02, C02 y S03, racha abre R01 y semana abre C01 y R02, según los datos disponibles. Guardar PNG crea una composición nueva con los datos del mapa sin las capas del otro editor. No publica en comunidad.

El mapa conserva el acceso al cliente autenticado. Se usa getPlatformAccess antes y después, con validatePlatformAccess, fecha del servidor y revisión de los valores del diseño. Al cerrar se cancela el render. Los datos deportivos provienen del estado local de la sesión. El permiso de acceso no certifica las métricas ni garantiza por sí solo que el Worker excluya a todos los retirados.

Para probar sin cuenta, desde la raíz ejecutar `node --test estudio/tests/datos.mjs estudio/tests/sesion.mjs` y servir la raíz con `python3 -m http.server 8080 --bind 127.0.0.1`. Abrir /estudio/tests/sesion.html. Se ejercitan los módulos de sesión y render con 18 PNG cuadrados y 36 consultas de acceso simuladas. No se monta Firebase. Las pruebas sin cuenta funcionan sin aplicar el parche.

Antes de habilitarlo, comprobar con cuentas de staging la respuesta para participación activa y retirada, el cambio de usuario, el cierre del compositor y la descarga en Android. Verificar también que el paquete sirva la ruta /estudio/.

### Opciones adicionales

El parche exige también que el cliente apunte a https://api-staging.elesfit.com.ar. El HTML independiente no carga la integración. El parche de esta versión sustituye al anterior y se aplica sobre los archivos originales.

| Entrada | Diseño | Condiciones |
| --- | --- | --- |
| Entrenamiento | Marca | Primer récord compatible con la modalidad guardada y con series hechas. Sin cargas ni repeticiones en el PNG. |
| Entrenamiento | Silueta | Duración disponible, foto elegida y autorizada, grupo y lado. |
| Fase | Ascenso | La función faseSuperada vuelve a confirmar el cierre. |
| Progreso | Volví y Pie de foto | Mensaje propio o foto con permiso y título. Cambiar de diseño descarta los campos. |
| Progreso | Ranking y Puntaje | Consentimiento en el formulario y en getRankingConsent. Solo la fila propia de getEpsRanking con corte hasta hoy. El archivo se identifica como provisional. El PNG de puntaje muestra total y corte sin desglose. |
| Progreso | Insignia y Finisher | Solo muestras. Se espera que getPrivateEps entregue ok y monolito con la proyección validada. Esta forma de respuesta está pendiente de confirmación con el servidor. Si falta, no se exporta. No se usa demoResult para conceder premios. |

Los formularios se muestran según el origen y se validan al guardar. La prueba HTML ejercita el selector y las exportaciones con funciones simuladas. No acredita la recepción de resultados reales, la disponibilidad de insignias en una cuenta ni el flujo de descarga nativo. No se consultan datos de producción.
