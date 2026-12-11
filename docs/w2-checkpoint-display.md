# W2 · Controles privados de E01

Esta rama reúne #33 y #37 sobre d0872a4. Sustituye la vista previa sin concesiones cuando se habilita la lectura. W0 puede integrar primero ambas dependencias y después revisar el cambio restante. No requiere #34 ni #38.

En staging de elesfit-90-staging, con EPS_CANONICAL_READ_ENABLED y EPS_MONOLITO_PREVIEW_ENABLED en true, EPS_MONOLITO_GRANTS_ENABLED permite leer las concesiones de los días 1, 30, 60 y 90. Los tres interruptores quedan apagados por defecto. Sin el tercero se conserva la vista previa. Para retirar la galería completa, apagar el segundo.

El servidor vuelve a comprobar acceso y revisiones después de consultar las concesiones. W3 determina el estado con la evidencia vigente. Si falla el almacenamiento opcional, se omite la galería y sigue disponible EPS. Las relecturas no constituyen una transacción. Una nueva revisión del snapshot requiere revalidar las concesiones.

Prueba local con datos ficticios mediante node --test backend/tests/eps-monolito-grant-store.test.mjs. Cubre una insignia ganada, evidencia ausente, cambio de revisión, revocación de acceso, interruptores y fallo de lectura. No escribe aprobaciones ni suma puntos. Pendientes el flujo administrativo auditado, CI y validación visual en staging y Android. Sin despliegue.
