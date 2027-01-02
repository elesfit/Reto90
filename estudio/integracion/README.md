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
| P01 | readRecord obtenido de recordDe en una serie finalizada y nombre del ejercicio. No se copia la carga. |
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

## Pendiente de integración

Conectar los callbacks en la nueva base autorizada, revisar el estado de participación y consentimiento en el servidor, disponer de concesiones oficiales para premios, validar las categorías acumuladas EPS y probar la experiencia Android con una cuenta de prueba. No sustituir el compositor existente hasta esa validación.
