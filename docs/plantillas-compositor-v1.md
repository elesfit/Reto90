# Piloto local de comunidad · Plantillas v1

Base aprobada `dd22f498abfe8633e21d1c6bf248b87373f4de3e`. La integración se mantiene en una rama aislada. No se realizaron despliegues, fusiones ni publicaciones en cuentas reales.

## Flujo

En loopback con `?plantillas=1`, el botón Piloto PNG del estudio ofrece S01 para entreno, R01 para racha y C01 para semana. En el compositor también se puede seleccionar una tarjeta compatible y tocar Diseñar. Los datos de la sesión se dibujan en el dispositivo. Los kilos requieren activación. El piloto descarta la foto y los textos del editor al preparar el diseño. Cancelar en la vista previa deja el editor abierto.

- Guardar PNG descarga la composición elegida sin invocar al Worker.
- Revisar Chispa prepara el formato 9:16. Revisar en el muro prepara 4:5. Se vuelve al compositor y se conserva la audiencia seleccionada o la preferencia del perfil. Para cambiar de formato se quita la plantilla y se elige otra.
- La publicación exige una segunda acción. El usuario revisa el destino y la audiencia en la confirmación. El texto opcional que escriba en el muro se valida como texto plano. Una Chispa con foto pendiente empieza sus 24 horas al aprobarse.
- Se usa el circuito de foto armada, con compressImage, validación JPEG, revisión y controles de visibilidad existentes. El JPEG puede reducirse para respetar el límite. El PNG externo mantiene las dimensiones originales.

## Contrato

La base rechazaba claves nuevas en cleanPost. Se conserva POST community/post y el límite de 480 KiB. El perfil con consentimiento informa templateVersion 1 y templateEdition del contexto autorizado. Sin esa capacidad la opción interna queda oculta y la exportación sigue disponible.

El contrato de plantilla permite exclusivamente kind mensaje, photo, audience, text opcional, chispa true opcional, templateId S01/R01/C01, templateVersion 1, templateEdition y requestId de 32 caracteres hexadecimales. El Worker deriva autor y edición y verifica la coincidencia con la edición activa. La imagen es una publicación personal moderada. Los números pintados no prueban rendimiento. No se persisten estadísticas duplicadas, HTML, instrucciones de dibujo, EPS ni credenciales de premio. El muro sigue siendo compartido entre ediciones conforme a la política vigente. El acceso de escritura exige inscripción autorizada. La pertenencia a una edición no sustituye los controles de audiencia y bloqueo.

El documento guarda el identificador y la versión junto a los campos existentes. El lector sólo devuelve metadatos reconocidos para fotos visibles. La imagen moderada es la representación común para clientes viejos, versiones desconocidas y clientes nuevos. No hay migración ni reconstrucción de publicaciones previas.

## Reintentos y eliminación

La clave aleatoria pertenece al borrador en memoria. Se reutilizan el JPEG y la clave ante una respuesta perdida. Un recibo privado en communityMembers/{uid}/trail/template~{requestId} se crea en el mismo commit condicional que el post, la foto y los contadores. Contiene tipo, identificador del post y huella de la solicitud normalizada. Una colisión de escritura vuelve a consultar el recibo. Un contenido o destino distinto con la misma clave devuelve 409. Si hubo un fallo ambiguo se debe revisar primero el muro o las Chispas antes de crear un borrador distinto.

La clave no se conserva entre recargas ni se usa para deduplicar dos publicaciones voluntarias. La eliminación o caducidad no permite recrear el contenido por reintento. El recibo sin imagen ni texto permanece mientras exista la cuenta comunitaria y se elimina en su purga. El almacenamiento crece un documento por publicación con plantilla. Revisar ese volumen antes de ampliar el piloto.

## Pruebas reproducibles

Desde la raíz con Node 24, Python, Playwright y Chromium disponibles, ejecutar

```sh
node --test backend/tests/community-service.test.js backend/tests/community-routes.test.js mapa/tests/comunidad.test.js mapa/tests/compartir.test.js mapa/tests/piloto-plantillas.test.js
python scripts/probar-compositor.py
python scripts/probar-piloto-local.py
```

La variable CHROMIUM permite indicar el ejecutable. La última prueba necesita el commit f8cc579 en el historial para comparar los nueve originales. En la ejecución aislada se leyó la copia verificada de ese archivo. Los tests de servicio usan Firestore en memoria y cuentas ficticias. El navegador usa transporte simulado y un servidor loopback. Se probaron el recorrido del estudio, el retorno al compositor semanal, descarga, cancelación de confirmación, cambio de audiencia, respuesta perdida y reintento idéntico. No se validaron en Android físico, Firebase real ni con el servicio externo de moderación.

## Compatibilidad y reversión

1. Para una futura prueba autorizada, validar primero el Worker compatible en un entorno aislado y verificar el perfil, la moderación, el retiro y la audiencia con cuentas ficticias. Luego habilitar el cliente de prueba. El interruptor de loopback sigue cerrado en otros hosts.
2. Si falla, quitar el parámetro, cerrar el editor y recargar. No reenviar borradores con un cliente que desconozca su clave. Conservar el Worker compatible hasta resolver reintentos pendientes.
3. Para revertir código, volver el cliente a dd22f49 y después revertir las dos bibliotecas del Worker. El Worker anterior rechazará los nuevos campos. No reintentar automáticamente como foto simple. Las imágenes creadas siguen visibles según las reglas existentes. No borrar publicaciones, recibos, auditorías ni colas de moderación para revertir.
