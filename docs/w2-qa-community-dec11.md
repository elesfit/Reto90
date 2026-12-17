# W2 · candidata de QA E01, 11/12/2026

Base compartida: 3b35b9f (#64–66 conservados). Base de comunidad: 52da0e0 (#68 incluye #67). Se incorpora QA W0 eee01c0 (#69, incluye #51/53/54/55), los controles #43/44 y las interfaces privadas EPS #33/37/40/41. Adaptación de c37533c al panel con inscripciones, participantes, ranking, edición, comunidad, registro y pruebas. No se fusiona ni se despliega.

## Validaciones

- Los recursos visuales y el diseño premium no se reemplazan. El mapa recibe una proyección de pasos, hábitos, sesiones y control; al cerrar sesión pierde su puente y deja de compartir estado.
- Comunidad utiliza endpoints del Worker, autenticación y autorización, limitación de frecuencia, perfiles separados, identificadores públicos opacos, moderación y fotos JPEG privadas. Se exige proyecto staging exacto incluso en las rutas y el cron. Se conserva la decisión de muro compartido, sin puntos EPS por comunidad.
- Borrar un post o comentario encola la limpieza de descendientes en la misma escritura atómica. El cron elimina reacciones, comentarios y sus índices inversos. No elimina padres activos. La salida vencida reclama la revisión del perfil antes de purgar; una reincorporación simultánea debe ganar la revisión o esperar la limpieza. La cola conserva el trabajo ante errores.
- EPS MONOLITO conserva las comprobaciones de revisión y los flags de lectura; no se activa la emisión de insignias ni se desbloquea E02. Los controles #41 siguen siendo un plan interno de aprobación, sin escritor oficial.
- El artefacto Android autenticado exige ELESFIT_ANDROID_STAGING=1, ID com.elesfit.reto90.staging, nombre ELESFIT QA y URL https://elesfit.com.ar/Reto90-staging/mapa/. No se utiliza ELESFIT_ANDROID_DEMO ni el APK com.elesfit.reto90.prueba. El workflow Android de la rama compila y conserva el artefacto de QA.

## Gate de despliegue con W0

W0 #69 verificó pruebas emuladas y navegador de su propia revisión, no esta combinación. IAM avanzado devolvió 403. Falta confirmar identidad exacta del servicio ligado al Worker, roles mínimos y ausencia de acceso cruzado a producción, recursos y datos exclusivamente ficticios de staging. No solicitar ni guardar claves. La verificación local no sustituye esta evidencia.

Antes de desplegar: CI de esta rama, emuladores Firestore y Storage, revisión de concurrencia de purga (incluidos contadores ante interrupción y paginación de grandes volúmenes), inventario de huérfanos preexistentes si los hubiera, frontend/backend del mismo SHA, permisos/flags explícitos, pagos reales apagados, E02 desactivada, rollback y autorización de W0. No borrar datos reales. La APK autenticada carga la URL remota de staging; hasta actualizarla no refleja esta candidata. Probar Android físico con cuenta ficticia, permisos denegados/concedidos, pantalla apagada, cambio de día, cambio de cuenta, navegación, animaciones, almacenamiento y restauración. Las pruebas de contrato nativo no sustituyen sensores físicos.
