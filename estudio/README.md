# Estudio 4.7 · Candidata para el mapa de pruebas

Parte de 211805e19d2ddf973299e650c023c7b262f1991e, publicado por el flujo 53305228459 de elesfit/Reto90-staging. Conserva el mapa de esa revisión y el editor autónomo 4.3. El historial de desarrollo de Estudio hasta 4.6 está en 0859d373fb89a9c5d35d7ba48f0dad9071af7a30.

El flujo manual de Pages de elesfit/Reto90-staging activa el selector al elegir esta revisión. El flujo del repositorio principal no lo activa. Usar el mismo calendario que el servidor y verificar que la revisión anterior siga vigente. El ensayo usó 2026-12-21 y 2027-03-22. No se requiere editar Firebase, Worker, APK ni producción. Para volver atrás, publicar la revisión previa de staging con su calendario.

La compilación añade Estudio en la copia temporal. La pantalla Compartir incluye «ELESFIT Estudio · Guardar diseño» para cuentas autorizadas de la primera cohorte. No se heredan capas del compositor. Las opciones dependen de los datos disponibles. El calendario de pruebas deshabilita las dos muestras de premios. La exportación integrada produce PNG. En Android queda pendiente comprobar que la aplicación guarde o comparta el archivo.

Se probaron los módulos pertinentes con datos sintéticos mediante Node 24 y Qt WebEngine. Ejecutar node --test estudio/tests/*.mjs. Para repetir el ensayo del compositor, servir localmente una copia temporal compilada con el calendario del piloto, colocando tests/compositor.html en la raíz de esa copia. La página intercepta la descarga y verifica sus dimensiones y la cancelación. No subir esa página al paquete web.
