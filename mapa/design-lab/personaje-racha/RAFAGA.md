# Ráfaga

Abrí [la demo](index.html) y tocá la llama. Empieza en el día 29 para que puedas ver el cambio de etapa al 30 y después el festejo corto del 31. Elegí 0 para ver a Ráfaga dormida. Desde ahí podés sumar el primer día o mover el control para ver cómo se despierta.

[Video](muestras/rafaga-demo.mp4) · [Etapas y tamaños](muestras/demo-393.png) · [Sin racha](muestras/sin-racha.png) · [Salto del día 90](muestras/salto-90.png) · [Día 30](muestras/festejo-30.png)

## Uso

El ancho del contenedor define el tamaño de la ilustración. Para el ícono de 34 px, usá un contenedor de ese ancho y pasá `chica: true`.

```html
<div id="racha" style="width:112px"></div>
<script src="rafaga.js"></script>
<script>
  const llama = mountRafaga(document.querySelector('#racha'), { dias: 29, chica: false });
</script>
```

- `llama.setDias(n)` actualiza la racha sin festejo. Al salir de cero, Ráfaga se despierta.
- `llama.celebrar()` suma un día al contador local y abre el festejo. No hace falta llamar antes a `setDias`. El festejo dura 4,4 segundos al llegar a 1, 7, 14, 30, 60 o 90 y 2 segundos en los demás días. Se cierra con Seguir o Escape.
- `llama.celebrar(29)` reproduce el paso de 29 a 30. El segundo argumento opcional `{ corta: true }` o `{ corta: false }` fuerza una duración.
- `llama.destroy()` cierra el festejo y retira la ilustración, los observadores y los eventos.

El componente no guarda datos. El calendario de la demo supone que la racha termina hoy. Con movimiento reducido, el festejo muestra el resultado directamente. No requiere WebGL.

Los [14 SVG estáticos](svg/) se generan desde el mismo dibujo que usa la animación. Para regenerarlos, ejecutá `node exportar.mjs` desde esta carpeta.
