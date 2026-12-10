# W2 · Preparación de aprobación de controles

Base d0872a4. Compatible con el contrato de lectura #37 y la conexión #40, sin modificar sus ramas. La preparación es interna y exclusivamente para staging E01; EPS_MONOLITO_APPROVAL_ENABLED debe activarse explícitamente.

Autoriza al administrador y al participante por el servidor, exige una regla aprobada para el control, snapshot vigente y control elegible según W3. Revalida autorización y revisiones antes de devolver un plan privado sin escritura. No permite autoaprobación ni premios finales.

El futuro escritor debe resolver nuevamente la identidad y comprobar atómicamente las revisiones del head, snapshot, regla y autorización, junto con la creación de aprobación y auditoría. La concesión debe referenciar la revisión persistida de la aprobación según #37. No usar el plan como autorización duradera ni exponerlo al cliente. No se crea ningún registro real ni se habilita ruta HTTP.

Pruebas sintéticas: aprobación elegible, regla borrador, evidencia ausente, cambio concurrente, invalidación, revocación de acceso, autoaprobación y formato de referencias. Pendientes integración del escritor, auditoría persistente y validación en emulador.
