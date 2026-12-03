# Validación del candidato — 03/12/2026

Candidato `integration/reto90-launch-dec03`, SHA `9477de5b6fb97a6d09899d3ca0494503c6d112b7`. Se confirmó por git fetch que su árbol coincide exactamente con la integración local. No se cambió código ni desplegó.

## CI aprobada

[Run 47078801175](https://github.com/elesfit/Reto90/actions/runs/47078801175), job 144156971114: success en todos los pasos. Incluye backend, autenticación/almacenamiento cliente, inventario, reglas Firestore con emulador, navegador sintético y contratos EPS/capacidad (incluido navegador EPS). La prueba anteriormente bloqueada por Chromium pasó en CI. Android: 8/8 contratos locales previos, sin prueba física.

## Staging real: pendiente para el candidato

[Último despliegue frontend verificado](https://github.com/elesfit/Reto90-staging/actions/runs/47019893270): build y deploy success; el log de checkout confirma `fc2bf09626ee7d47a0475969a4c1e79d71076769`, no `9477de5`. El hotfix anterior evitaba exponer el nuevo esquema semanal antes de desplegar el Worker compatible. No se puede considerar el recorrido real del candidato validado con ese frontend.

Revisión defensiva del empaquetado: `build-staging.mjs` copia `mapa/` completo, el workflow publicado elimina `mapa/tests`, documentación Markdown y archivos específicos, pero no excluye `mapa/design-lab/` (contiene prototipos, fixtures, archivos demo y tests). El handoff EPS exige excluirlos de la entrega pública. W2 debe incorporar una exclusión explícita y una prueba del artefacto antes de desplegar el candidato. No se verificó exposición remota de esos archivos ni se consultó información de participantes.

## Criterio de aceptación

1. W2 coordinar exclusión del laboratorio, revisión de artefacto y compatibilidad de Worker/frontend; conservar flags y aislamiento.
2. Desplegar únicamente staging con SHA revisada y verificar cuentas QA, acceso, estados, persistencia, revocación y módulos bloqueados.
3. W1 verifica sandbox/cupos; W3 valida EPS provisional sin premios oficiales. Android físico pendiente.

Resultado: CI aprobada; candidato no certificado todavía en staging real. No cambiar porcentaje formal de hitos ni habilitar producción/pagos reales. Consultar `docs/w0-release-gates-dec03.md` para responsables y fechas.
