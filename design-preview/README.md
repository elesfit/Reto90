# ELESFIT Design Preview

Vista privada de revisión visual para celular. El selector superior abre 28 destinos y el botón circular reinicia los datos del atleta de muestra. Cada destino conserva la navegación propia de su componente. Las escenas pueden mostrar días y puntajes distintos, porque son ejemplos independientes. Usar únicamente datos ficticios.

La fuente de verdad es el código de la app en GitHub. El generador toma el mapa, los formularios, el dashboard, la administración, las vistas de W3 y el arte MONOLITO desde sus rutas originales. Solo en la salida separada sustituye los clientes remotos por muestras, elimina el registro de service workers y añade el menú. La galería del ranking usa el renderizador real con estados ficticios. No se emiten premios. La tienda y asesorías todavía son tarjetas sin pantalla propia. El mapa E02 continúa en preparación.

## Actualización

Desde una revisión coordinada que incluya este directorio, generar en un directorio nuevo fuera del repositorio y verificarlo.

    node design-preview/build.mjs /tmp/revision/dist-preview
    node design-preview/verify.mjs /tmp/revision/dist-preview

La CI vuelve a generar y verificar cuando hay cambios relevantes en PR. Después de revisar la navegación, W2 actualiza la versión del mismo sitio privado y conserva el enlace. La actualización de la URL es manual. Nunca copiar la salida a Pages, al Worker de staging o a producción. El paquete generado es descartable.

## Coordinación

- W3 mantiene los componentes, fixtures y cálculos de laboratorio EPS. Comunicar cambios de rutas y nuevos estados en ESTADO.
- Claude mantiene el diseño compartido en los componentes originales. Informar nuevas pantallas y recursos para incorporarlos al selector.
- W2 mantiene el generador, el aislamiento, la navegación de muestra y el enlace privado. W0 integra las dependencias de #46 y revisa la versión.

La verificación automática comprueba importaciones, política de conexión local y 90 imágenes de las 15 insignias. La prueba visual local cubrió inicio, bienvenida, entrenamiento, ranking, administración, panel EPS y galería. Quedan la revisión física en Android y la actualización del grupo legado de mayo cuando se migre la app. El contenido de prueba no representa permisos ni resultados reales.

### Revisión visual del 4 de diciembre

W2 integró ocho fotografías existentes de Higgsfield en `assets/v/app`. Son copias WebP para la aplicación. No dependen de enlaces temporales. Claude puede actualizar la composición en `mapa/ui/cinematic.css`. Mantener el isotipo EF original y el texto como HTML. La portada muestra acumulados del reto, incluidos pasos y hábitos. El porcentaje corresponde al cumplimiento registrado. La fase visible usa la misma función que el mapa, incluido el cierre.

W3 conserva EPS y MONOLITO. No se modificaron puntuaciones, autorizaciones ni fechas. Falta revisar el teléfono físico y extender el tratamiento fotográfico a las demás vistas. Regenerar la Preview desde esta rama o su integración y ejecutar verify.mjs antes de actualizar el enlace privado.
