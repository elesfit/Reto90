# W2 — invalidación atómica de fuentes EPS (3/12/2026)

Base `7eaf741`, compatible con el almacenamiento interno #25 (pendiente). No desplegar ni activar EPS.

Los cambios de respaldo semanal (entrenamientos, cargas, hábitos, pasos), evaluación y objetivo actual en staging exacto incorporan una segunda escritura condicional al mismo commit de origen. La cabeza privada `head-v1` pasa a `invalidated`; la revisión del snapshot anterior se vacía, sin borrar eventos ni sancionar a nadie. Si no hay cabeza se crea un centinela revisionado. Un conflicto aborta el commit completo y conserva las dos copias. No se invalida un objetivo o evaluación idénticos que el servicio ya trata como no-op. No requiere activar flags EPS: una pausa de función no debe conservar puntuaciones viejas después de editar fuentes.

El futuro escritor canónico debe capturar revisión de cabeza **antes** de leer las fuentes, construir el snapshot desde inventario completo vigente y usar esa revisión esperada en su compare-and-set. No leer cabeza recién al final y tratarla como prueba de frescura. Un cambio de origen durante la reconstrucción obliga a volver a leer/revisar; no conlleva revocación automática de decisiones previas.

Pendientes: invalidación por cambios de plan, revisión administrativa y consentimiento/estado con roster de clasificación; autorización actor/revisor, evidencia exacta, fuente revisada y commit canónico; pruebas emulador/E2E. El cambio no devuelve puntuaciones ni modifica producción.
