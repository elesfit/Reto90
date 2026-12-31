# Qué funciona solo en la web de prueba

Revisado por Claude el 31/12/2026 leyendo el código. Son límites puestos a propósito y con pruebas que los cuidan: abrirlos es decisión de Leandro. No se cambió ninguno.

| Función | Hoy en producción | Para cuándo hace falta | Recomendación |
| --- | --- | --- | --- |
| Ranking desde el día 1 | No. Solo se vería la tabla que se publica a mano desde el panel | 1/2 | Abrir. Leandro ya decidió que se vea desde el primer día |
| Comunidad, amigos, canal y su moderación | No | 1/2 | Abrir, junto con la tarea diaria que borra los datos de quienes se van |
| Aviso de registro nuevo por Telegram | No | 5/1 | Abrir. Sin esto no avisa cuando alguien se registra |
| Ingreso con Google | No, el botón no aparece | 5/1 si se quiere ofrecer | Puede esperar: usuario y contraseña alcanzan |
| Copia privada de las fotos | No, quedan en el celular | 1/2 | Esperar. Falta la revisión de privacidad y dónde se guardan |
| Formulario de arrepentimiento | No, pero la página de venta tiene el botón por WhatsApp | 5/1 | Alcanza con WhatsApp; confirmarlo en la revisión legal |
| Placas finales oficiales | No | 24/5 | Más adelante |
| Cobro automático | No, solo pruebas | — | No tocar. Se vende por link y con aprobación manual |

## Cómo se abriría

Cada función pasaría a tener su propio interruptor, apagado por defecto. Nada cambia en producción hasta prenderlo, y prenderlo pide el OK de Leandro. Además, el servidor de producción necesita sus claves, límites de uso y tareas diarias; en los repositorios revisados no hay un proceso de publicación para ese servidor.

## Error arreglado de paso

La app no mostraba la tabla publicada desde el panel: decía «Todavía no hay una tabla disponible».

## Estado del servidor de producción (consultado el 31/12, solo lectura)

- `api.elesfit.com.ar/health` responde `"stage":"scaffold"`: es la versión inicial. Las rutas de acceso a la plataforma y de avance semanal dan 404.
- La app publicada en `elesfit.com.ar/Reto90/mapa/` usa la caché `reto90-mapa-v16`; staging va por la v98.
- Para el 3/1 no alcanza con subir la app: hay que publicar también el servidor completo, con claves, límites, reglas de datos, contador de cupos y tareas diarias, y probar un registro de punta a punta.
