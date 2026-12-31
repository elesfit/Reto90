# App instalable, avisos y actualizaciones · propuesta (31/12/2026)

Nada de esto está publicado. Falta el OK de Leandro en cada punto.

1. **La app Android ya existe** (Capacitor, `native/`; la arma `android-build.yml`). Abre en pantalla completa y carga la web, así que casi todos los cambios llegan sin reinstalar. No hacen falta PWABuilder ni `assetlinks.json`.
2. **Falta una firma fija.** Hoy cada instalador sale con una firma de prueba que GitHub genera de nuevo, y Android rechaza instalarlo encima del anterior. Hay que crear una clave, guardarla en los secretos de GitHub y tener una copia fuera. Si se pierde, no se puede actualizar la app instalada.
3. **Página de descarga:** borrador `index.html` de esta carpeta, para `elesfit.com.ar/app`. Botón apagado hasta que exista el instalador firmado.
4. **Aviso de versión nueva:** solo para cambios nativos. La app instalada compara su versión con un archivo de la web. No hace falta Firebase Remote Config ni consultar GitHub.
5. **Avisos con la app cerrada:** hoy no existen. Necesitan Firebase Cloud Messaging, guardar un identificador del celular (dato nuevo) y sumar un texto a la política de privacidad. El servidor es Cloudflare, no Firebase Functions: las funciones pegadas no sirven tal cual. Primera etapa propuesta: racha en peligro a las 20:30 y respuestas en Comunidad. El aviso «te pasaron en la liga» espera la regla de las ligas.
