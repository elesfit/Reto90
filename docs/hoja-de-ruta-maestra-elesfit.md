# ELESFIT — directiva maestra y hoja de ruta

Fecha: 1/12/2026. Titular: ELESFIT. Repositorio `elesfit/Reto90`. Base técnica verificada: PR #8 `auth-access-control`, commit `32380bdf34fa5e46fc6f75a2d0121e1fa793bbf0`, CI backend/emulador/navegador y Android APK/AAB staging aprobadas. PR #7 D1 permanece como prototipo, no fusionar. Este documento guía el desarrollo; no autoriza cobros, contratación de servicios, cambios productivos, envío de datos reales ni publicación.

## Objetivo y principios

ELESFIT es una plataforma de entrenamiento personal, con una cuenta permanente Firebase Auth y permisos independientes por producto, servicio y edición. Automatiza administración, no sustituye al entrenador: Leandro crea y adapta personalmente cada planificación y responde consultas reales. Mantener Firestore como fuente única de datos, Worker existente como frontera de autorización, y almacenamiento privado de archivos (sin duplicar bases). La prioridad absoluta es lanzar el Reto ELESFIT 90 el lunes 4/1/2027 a las 00:00 de Argentina (fecha del servidor), sin retrasarlo por módulos posteriores.

## Orden y alcance

| Fase | Entregable | Criterio de terminación |
|---|---|---|
| 1 | Reto | Login, mapa, ranking provisional/antifraude, pasos, seguridad y funcionamiento real verificados |
| 2 | Prelanzamiento | Perfil/control inicial, fotos voluntarias privadas, preparación de sensor, contacto, instrucciones y acceso automático; actividad previa excluida |
| 3 | Pagos del reto | Mercado Pago sandbox, verificación backend, idempotencia, estado, auditoría y aprobación manual segura; ningún cobro real hasta autorización |
| 4 | Administración/notificaciones | Operaciones del reto, permisos, estados, excepciones, eventos y alertas sin datos sensibles |
| 5 | Android | Web/PWA, APK físico, AAB firmado, políticas Play y liberación aprobada |
| 6 | Asesorías | Plan Base/Pro/Élite, acceso independiente, formulario, planificación humana |
| 7 | Comunicación y seguimiento | Chat interno, texto/fotos/video, controles semanales y mensuales, calendario/nutrición |
| 8 | Suscripciones y packs | Renovación manual/automática autorizada, cambios, vencimientos, paquetes trimestrales |
| 9 | Recetario/productos digitales | Hotmart existente, verificación de compras y biblioteca posterior |
| 10 | Tienda | Catálogo, carrito, stock, variantes/talles, pedidos, envíos y seguimiento |

No desarrollar fases 6–10 en esta etapa salvo estructura, estados y tarjetas sin rutas rotas. La tarjeta Reto depende de la autorización del servidor; asesorías y tienda van grises con EN DESARROLLO. Recetario de 80 recetas puede consultarse como producto existente; conservar Hotmart y su entrega. No mostrar compras externas en distribución Play sin revisión del programa aplicable. Login/registro/recuperación/verificación de correo son de ELESFIT; términos y privacidad deben ser accesibles y aprobados antes de publicar. El panel debe ser móvil primero, claro/oscuro legible.

## Reto y permisos

`participants` y `privateAccounts` mantienen identidad y estado; `enrollments` y `editions` gobiernan acceso. Estados: pending, blocked, prelaunch, read-write, read-only. Cohorte ene27 inicia 2027-02-01T03:00:00Z, abr27 el 10/5 (zona America/Argentina/Buenos_Aires); los IDs históricos no cambian. El estado administrativo puede pausar, terminar o conservar programada; gestionar fechas y futuras ediciones mediante servidor/auditoría, sin contar actividad preinicio. Los usuarios autorizados pueden completar perfil/medidas, fotos voluntarias, formularios, permisos de pasos y contacto con entrenador. Antes del inicio no se monta mapa, no se contabiliza actividad, y ranking sigue provisional hasta verificación adicional. Notificar con mensajes genéricos, no con información de salud o fotos.

## Pagos nacionales e internacionales

Ver `arquitectura-pagos-multiproveedor.md`. La habilitación de acceso depende de verificación backend, jamás del regreso exitoso del checkout. Empezar con Mercado Pago Checkout Pro en pruebas para Argentina; posteriormente evaluar PayPal u otros proveedores compatibles con vendedores argentinos, Hotmart, Play Billing y monedas ARS/USD/EUR. No seleccionar proveedor por suposiciones: confirmar disponibilidad, cobro, liquidación, comisiones, contracargos, requisitos fiscales y comerciales. No activar cobros reales, recursos pagos ni nuevos servicios sin autorización.

## Asesorías (diseño futuro, no implementado)

Planes Base, Pro y Élite; mensual/trimestral, beneficios independientes, precios y promociones editables por el entrenador, historial, renovación, vencimiento y cambio de plan. Flujo: registro → plan/duración → pago → verificación → permiso → bienvenida → formulario → aviso al entrenador de nueva contratación y de formulario recibido → preparación humana → publicación por entrenador → notificación de disponibilidad → asesoría activa. Estados: pago pendiente, formulario pendiente, formulario recibido, planificación en preparación, planificación disponible, activa, próximo vencimiento, vencida. Suscripciones requieren autorización expresa y cancelación clara. Nunca generar una rutina automática genérica ni simular conversación humana.

Texto previsto de preparación: **ESTAMOS PREPARANDO TU PLANIFICACIÓN**. Tu entrenador analiza tus objetivos, experiencia, disponibilidad y necesidades. El plazo estimado es 24 a 48 horas hábiles desde el formulario inicial completo; fines de semana y feriados pueden ampliar el plazo. Mientras tanto, completá tu perfil y comunicáte con tu entrenador. Gracias por confiar en ELESFIT. El plazo, días laborables/feriados y excepciones serán configurables; no prometer fecha automáticamente sin capacidad real.

Formularios configurables por servicio: datos personales, edad, peso/altura/medidas, objetivos, experiencia, disponibilidad, equipamiento, alimentación/preferencias/restricciones, lesiones/limitaciones, actividad, fotos voluntarias y observaciones. Controles semanales/mensuales posteriores. Datos de salud, lesiones y fotos requieren consentimiento y protección reforzada; no incluirlos en perfiles públicos, logs, ranking, notificaciones o links compartidos. Entrenador y alumno podrán hablar por WhatsApp existente y, posteriormente, chat interno con texto, fotos, videos técnicos, ejercicios y consultas. El entrenador conserva toda decisión de atención y diseño.

Entrenamiento futuro: crear desde cero o plantillas, ejercicios y días, series/repeticiones/cargas, RIR/RPE, descansos, top set/back-off, drop set/rest-pause, instrucciones/videos, ajustes, historial, adherencia, calendario, nutrición y progreso. Objetivo: sustituir PLANNI progresivamente, no antes del reto.

## Administración, eventos y tienda

Panel privado para usuarios, aprobaciones, cohortes, asesorados, formularios, planes pendientes, rutinas, nutrición, calendarios, peso/medidas/fotos, progreso, pagos/ingresos, suscripciones, vencimientos, precios, descuentos/cupones, permisos, ranking, productos, pedidos y notificaciones. Toda mutación sensible auditable y con intervención manual cuando corresponda. Eventos posteriores: alta, contratación, aprobación o problema de pago, formulario, plan pendiente/disponible, controles, mensajes, vencimiento, renovación, compra. Notificaciones internas/push/email; evaluar WhatsApp Business oficial sin prometer ni contratar. Nunca enviar datos sensibles en contenido push/email.

Recetario: 80 recetas en Hotmart; sin migración ni copia del producto. Futuro: compras verificadas, biblioteca personal, beneficios por plan, promos y más ebooks. Tienda en desarrollo: recetarios, guías, indumentaria ELESFIT, accesorios, suplementos; stock, variantes, precios, descuentos, pedidos/envíos. No implementar ecommerce ahora; comprobar requisitos comerciales y regulatorios antes de vender.

## Marca, seguridad y publicación

Negro #000000, carbón #121212, gris #8C8C8C, blanco #FFFFFF, rojo profundo #A13036, rojo #E6454D; Oswald títulos, Teko datos numéricos, Poppins cuerpo. Premium, deportivo, moderno, cinematográfico, minimalista, móvil primero. Contraste claro/oscuro. Conservar logo original. Firebase único, credenciales en Worker, permisos independientes, auditoría, copias y recuperación, reglas fail-closed, pruebas con datos ficticios, privacidad general y de salud, ningún cliente modifica sus permisos ni pagos. APK/AAB no equivalen a prueba física; Play requiere revisión de permisos, privacidad, distribución y firma final.

## Medición y método

No usar commits como porcentaje. Mantener listas de aceptación: reto (12 hitos de auditoría y validación) y plataforma (20 entregables verificables abajo, además de las 10 fases). En esta base: 7/12 del reto verificados (58%), CI modular incluida en el hito CI; aún faltan infraestructura staging, E2E real, Android físico, antifraude/fotos privadas, revisión final. Esta cifra no es porcentaje de esfuerzo ni tiempo restante. Actualizar al cerrar cada hito verificable. Trabajar sin consultas rutinarias, preservar PR #8 como borrador y pedir intervención solo por acceso, credenciales, seguridad, costos, publicación o decisión comercial.

| Entregable de plataforma (criterio verificable) | Estado |
|---|---|
| 1. Cuenta ELESFIT: flujos sintéticos de Auth y API aprobados | Verificado CI |
| 2. Panel de cuatro tarjetas + bloqueo modular, prueba browser | Verificado CI |
| 3. Calendario/permiso servidor + prelanzamiento sin mapa | Verificado CI |
| 4. Administración de estado/inscripción/cuenta con auditoría | Verificado CI |
| 5. Contrato nativo pasos + permiso prelaunch | Verificado CI (no dispositivo) |
| 6. Artefactos Android APK y AAB staging | Verificado CI (sin firma release) |
| 7. Control inicial sincronizado con autorización y auditoría | Verificado CI sintética |
| 8. Fotos privadas de inicial/controles (incluye retención) | Implementación inicial staging, validación real y política de retención pendientes |
| 9. Staging y flujos E2E reales | Pendiente |
| 10. Ranking antifraude y criterios de premios | Pendiente |
| 11. Pagos sandbox del reto | Pendiente |
| 12. Documentos legales aprobados y derechos/supresión operativos | Borrador; pendiente |
| 13. Eventos/notificaciones admin y usuario | Pendiente |
| 14. Asesorías: planes y formulario | Pendiente |
| 15. Planificación humana y publicación | Pendiente |
| 16. Chat/seguimiento y controles | Pendiente |
| 17. Suscripciones, packs, renovaciones | Pendiente |
| 18. Hotmart compras verificadas/biblioteca | Pendiente |
| 19. Tienda operativa | Pendiente |
| 20. Android físico y publicación Play firmada/revisada | Pendiente |

Plataforma: 7/20 entregables con criterio completo (35%), tras CI del commit `82c2f15786b92988ad6fa2c0aa9efa6784f9e569` (backend #46595667817 y Android #46595667831 aprobados). El producto integral tiene 0/10 fases completamente cerradas, porque las fases abarcan más que los artefactos y pruebas sintéticas. No reducir el avance del reto por añadir alcance futuro.

## Implementación en curso tras la directiva

Control inicial: endpoint participante GET/POST `/v1/reto90/initial-control` y GET `/admin/initial-control` con autorización existente, `EDITION_LIMITER`/`ADMIN_LIMITER`, guardado únicamente en staging por flag `BASELINE_SYNC_ENABLED`, consentimiento expreso, control optimista y auditoría de consulta sin medidas. No crea otra colección: documento `initial-control-v1` en la jerarquía de progreso existente, bloqueado a SDK directo. No registra entrenamientos ni pasos. Prelanzamiento permite restaurar datos de cuenta y añadir contacto WhatsApp existente; nuevo dispositivo recupera control cuando no hay progreso local, sin sobrescribir historial. Fotos siguen locales. Bienvenida enlaza borradores de términos y privacidad; no publicarlos como finales. Recetario es informativo, sin checkout ni redirección de compra en la app hasta validar canal; tienda y asesorías bloqueadas. No se modifica Hotmart. 223 pruebas locales verificadas; CI nueva pendiente.

Posteriormente se incorporó el prototipo privado para fotografías iniciales: `BASELINE_PHOTOS_ENABLED=true` y binding privado `PRIVATE_PHOTOS` exclusivamente staging, sin provisionar R2. Tres vistas por control, claves opacas aleatorias generadas en backend, consentimiento voluntario por foto, JPEG limitado y cabecera/dimensiones comprobadas, consultas autorizadas sin URLs públicas y auditoría admin. Carga/restauración/retiro explícitos en prelanzamiento, consulta admin temporal mediante blob URL. El almacenamiento por defecto sigue local. 227 pruebas locales, CI de la ampliación de fotos pendiente; debe probarse con archivos sintéticos válidos y R2 real aislado, revisar validación completa de imágenes, retención, derechos y supresión post-inicio antes de habilitar datos reales. No cuenta como hito completo de fotos privadas.

CI del commit de fotos `cc102705837b5f7f6bb9408b493f6fe1e7b2a150` aprobada (backend #46596454746 y Android #46596454919). A continuación se añadió consulta administrativa de revisión y verificación de cumplimiento independiente de las declaraciones del cliente, con corte temporal de servidor, precondiciones de versión y auditoría. El candidato interno sigue no oficial incluso con 90 días y criterios completos. Véase `contrato-revision-ranking.md`. 231 pruebas locales aprobadas; CI de esta nueva ampliación pendiente. Sin staging real, no dar por cerrado antifraude ni almacenamiento privado; los porcentajes se conservan hasta verificar los criterios restantes.

Preparación de staging: se añadió `scripts/check-staging-config.mjs`, validación estructural local de separación de proyectos, configuración de frontend/Worker, seis namespaces, cuenta dedicada y banderas de fotos sin exponer secretos ni contactar proveedores. El generador de frontend restringe el destino y evita sobrescribir directorios no identificados. La caché OAuth vuelve a validar la configuración del proyecto y cuenta antes de reutilizar un token. 234 tests locales correctos; no se provisionó ni validó infraestructura remota.
