# W2 · Selector de edición en el panel

Depende de #45. La respuesta ya existente /v1/platform/access añade un estado E02 opcional únicamente en el host staging, proyecto exacto y con ELESFIT_E02_ENABLED=true. Se obtiene del UID verificado de la sesión y su inscripción específica. No expone UID o documentos privados. Si falla la lectura opcional, el dashboard E01 conserva su respuesta.

El panel de servicios muestra una tarjeta E02 con fechas y estado de inscripción. El participante puede abrir su ficha y volver a E01. El mapa de E02 queda bloqueado incluso con inscripción aprobada, hasta migrar sincronización y autorización de todas las rutas. La tarjeta no utiliza ni modifica los datos locales, servicios de progreso ni permisos de E01.

Las pruebas unitarias cubren la lista y el aislamiento de fallo. El smoke test de navegador sintético cubre abrir E02, comprobar el mapa bloqueado y volver a los servicios. Pendiente ejecución CI/navegador/emulador y validación Android. No se activa la opción en staging remoto ni producción. W0 debe integrar después de #45.
