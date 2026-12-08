# Continuidad del Reto ELESFIT 90 — 1/12/2026

## Calendario vigente (corrección del 8/12/2026)

> La tabla de más abajo es el registro del 1/12 y quedó **supersedida**: ya no hay preventa desde el 14/12 ni venta general desde el 4/1. Calendario vigente según Leandro, en hora argentina, igual que `index.html` de `main` (`CONFIG.apertura`, `CONFIG.general`, `CONFIG.cierre`) y `ESTADO.md` de `coordinacion/estado`:

| Etapa | Fechas (Argentina) |
|---|---|
| Lista de espera gratuita por WhatsApp, sin cobrar ni reservar cupo | diciembre de 2026, hasta que abra la preventa |
| Preventa fundador, $30.000, solo para la lista de espera | 5/1/2027 00:00 al 18/1/2027 23:59, **siempre que la revisión del 29/12 confirme que el circuito está listo** |
| Inscripción general, $39.000 | 19/1/2027 00:00 al 31/1/2027 23:59 |
| Inicio del reto | lunes 1/2/2027 |

## Calendario comercial del 1/12 (supersedido)

La página comercial de `4845c2c8b84c307382540d3f8685dc86109643e7` fue integrada en la rama de acceso. Las fechas anteriores de enero y abril quedan supersedidas; no se renumeran los IDs de inscripción.

| Hito | Argentina (00:00) |
|---|---|
| Lista de espera hasta | 14/12/2026 |
| Preventa exclusiva $30.000 | 14/12/2026–04/01/2027 (fin exclusivo) |
| Venta general $39.000 | 04/01/2027–01/02/2027 (fin exclusivo) |
| Inicio primera cohorte `ene27` | 01/02/2027 |
| Fin primera cohorte (exclusivo) | 02/05/2027 |
| Inicio segunda cohorte `abr27` | 10/05/2027 |
| Fin segunda cohorte (exclusivo) | 08/08/2027 |

Se conservaron los recursos y el mapa modular de la rama protegida al resolver el conflicto. Las reglas Firestore, las etiquetas administrativas, los fixtures y la documentación usan las fechas correctas. El Worker sigue determinando autorización por hora de servidor, inscripción y estado de edición. Se agregó una prueba de coherencia entre landing, reglas, calendario del mapa y Worker. La ventana real de `editions/ELESFIT_90` debe verificarse en staging antes de producción; no se modificó la consola Firebase.

## Pruebas y seguimiento

- Merge remoto `98674a3b299e13a6fd1405b019d5f0de569d2094`: 241 pruebas locales aprobadas. CI Android [313](https://github.com/elesfit/Reto90/actions/runs/46674833209) aprobada; CI backend [633](https://github.com/elesfit/Reto90/actions/runs/46674832841) aprobó unitarias, almacenamiento/cliente y emulador Firestore, pero falló al descargar paquetes Ubuntu para instalar Chromium. No falló una aserción de la app; la prueba de navegador quedó sin ejecutar. Se fija el runner a Ubuntu 24.04, con reintentos acotados; no se elimina ninguna prueba.
- Catálogo: 1.324 filas verificadas, 2.648 posiciones previstas, 12 asociaciones de 76 posiciones de rutinas, 0 archivos originales aprobados. Ver [contrato de biblioteca](biblioteca-ejercicios-elesfit.md).
- Revisión `04b05c287369447ed019ef80533d9487bf2c2181`: 163 pruebas backend y 85 web/nativo (248 totales); CI [backend 635](https://github.com/elesfit/Reto90/actions/runs/46675844778) y [Android 314](https://github.com/elesfit/Reto90/actions/runs/46675844696) aprobadas, incluida la prueba de navegador y emulador. Esto no equivale a un despliegue.
- Seguimiento de persistencia: repositorio de progreso ligado a la sesión inicial, bloquea cambio de UID, resultados asíncronos obsoletos y acceso genérico a `initial-control-v1`. Se agregó proyección semanal y reconciliación pura (conflictos sin sobrescritura ni borrado), sin modificar Firestore ni conectar sincronización automática. Última ejecución local: 163 backend, 92 web/nativo = 255 pruebas aprobadas. Ver `mapa/PROGRESS-REPOSITORY.md` para limitaciones y requisitos de integración.
- Pagos: primero Mercado Pago sandbox, sin llamadas ni rutas. Normalizador offline de respuesta consultada por API oficial futura y cinco pruebas adicionales (importe/moneda exactos, comercio/orden/ID, estado, devoluciones, duplicados y datos privados descartados). Resultado local actualizado: **168 backend + 92 web/nativo = 260 aprobadas**. No cambia el estado de ninguna inscripción. Ver `docs/arquitectura-pagos-multiproveedor.md`.
- PR #8 continúa borrador. No fusionar PR #7 (prototipo D1 antiguo). No se desplegó a Firebase, Cloudflare ni producción, ni se habilitó ningún cobro. No se generaron videos ni se consumieron créditos.

## Próximo bloqueo real de lanzamiento

Mantener hitos de lanzamiento: Reto 7/12 (58%), plataforma 7/20 (35%); no confundirse con componentes técnicos unitariamente probados. Se necesita un entorno aislado con Firebase y Worker/bindings reales (sin datos productivos), verificar el correo, inscripción y revocación de usuarios, fechas, fotos privadas, ranking provisional, persistencia y sensor Android físico. Antes de publicar, validar las reglas de premios, privacidad y retención y la configuración de la edición. Pagos deben quedar en pruebas sin cobros reales hasta contar con autorización y validación del proveedor.
