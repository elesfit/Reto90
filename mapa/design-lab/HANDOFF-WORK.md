# Entrega al Work visual
Base técnica revisada: PR #13, 7fdc8b31adf66adf9493da0c2136c620d81d54fc.
Rama: design/elesfit-visual-system-dec02.
Comparación inicial: 29 commits, 9 archivos nuevos, todos bajo mapa/design-lab. No cambios funcionales.
Comprobaciones ejecutadas mediante lectura GitHub: 12 vistas, 0 IDs duplicados, 0 destinos inexistentes, 0 referencias JS inexistentes, llaves CSS equilibradas, sin llamadas directas a red o almacenamiento en demo. No es validación sintáctica completa.
Entrega: index.html, prototype.css, interactions.js, states.js (laboratorio); integration-preview.css (candidato limitado); visual.test.mjs (pruebas Node); VISUAL-QA.md y STAGING-INTEGRATION.md.
Orden de trabajo:
1. Recuperar rama técnica vigente y comparar nuevamente. No fusionar toda la rama visual.
2. Ejecutar node --test mapa/design-lab/visual.test.mjs. Corregir fallos y registrar salida.
3. Servir el repositorio localmente y ejecutar QA de las 12 vistas en navegador. Capturar modo claro/oscuro, 320/360/390/768/1280 px. Revisar encuadres y video real.
4. Copiar únicamente CSS candidato a staging aislado y activar temporalmente según STAGING-INTEGRATION.md. Comparar antes/después, verificar reversión.
5. Adaptar progresivamente componentes de maqueta a selectores y datos existentes; no sustituir lógica, permisos, ranking, pasos ni pagos. No conectar datos ficticios.
6. Ejecutar regresión con cuentas ficticias y revisar accesibilidad. No publicar producción. Entregar evidencias, bloqueos y cambios concretos.
Pendiente: ejecución Node, navegador, integración efectiva y dispositivos. No afirmar que el 90% estimado representa finalización real.
