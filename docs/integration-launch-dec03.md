# Integración de lanzamiento — 3/12/2026

Rama candidata independiente `integration/reto90-launch-dec03`. No despliegues ni modificaciones a producción.

## Bases verificadas

| Rama | SHA de origen |
| --- | --- |
| Continuidad app | `d6e6c62` |
| Comercial | `e3be3b4` |
| Diagnóstico staging | `fc2bf09` |
| EPS | `0c3ce07` |
| Landing aprobada en main | `2887c55` |

Se integraron las cuatro puntas técnicas preservando su historial. Se resolvieron los dos conflictos del diagnóstico comercial conservando las comprobaciones de sesión, visibilidad y ausencia de cuerpo del GET de continuidad. La landing se tomó exactamente de `main`, sin editar textos de Claude. El EPS sigue siendo candidato aislado; no se publica ranking ni premios oficiales.

## Pruebas locales

- Backend: 216/216 aprobadas.
- EPS, capacidad comercial y frontend: 157/158; la prueba visual restante no pudo iniciar Chromium (ejecutable del sistema ausente). CI usa el Chromium instalado por Playwright, con opción de ruta explícita.
- Contratos Android: 8/8 aprobados.
- Inventario multimedia y `git diff --check`: aprobados.
- Se habilitó CI de pruebas en la rama candidata, sin pasos de despliegue.

## Pendiente

- Validar CI y pruebas de navegador/emulador; posteriormente E2E con staging y dispositivo físico.
- Revisar ramas antiguas visuales y nativas sin fusionarlas automáticamente.
- Resolver divergencia entre ranking anunciado en landing y EPS candidato con Leandro; hasta entonces no oficializar puntos, premios ni criterios.
- Verificar readiness de Mercado Pago y plan B manual antes de preventa del 5/1; no activar pagos reales.
- Mantener únicamente Reto90 activo al lanzamiento del 1/2/2027 y verificar bloqueos de los demás módulos.
