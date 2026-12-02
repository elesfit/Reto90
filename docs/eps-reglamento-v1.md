# ELESFIT EXPERIENCE & PERFORMANCE SYSTEM — EPS v1 candidato

Estado: propuesta técnica para staging, no reglamento comercial publicado. Edición inicial: 1/2/2027. Los premios y su valor requieren aprobación posterior.

## Fórmula

Para cada categoría c, el servidor asigna antes del inicio N oportunidades en los 90 días, con peso W. Cada oportunidad tiene crédito verificado q=0 o 1 (en deporte y función también 0,5). Puntos acumulados = floor(W × suma(q)/N); redondear una sola vez por categoría, nunca por evento. El total es la suma de las siete categorías. El denominador no se reduce porque haya días pendientes. Los puntos pendientes se muestran aparte, no como saldo confirmado.

| Categoría | W | Oportunidad y criterio |
|---|---:|---|
| Entrenamiento | 3000 | Sesión prevista, completada o adaptación equivalente autorizada. Una por día, sin bonos por carga o volumen adicional. |
| Disciplina | 2000 | Una misión de organización diaria: revisar plan y confirmar acción prevista o descanso. No duplicar puntos por abrir la app repetidamente. |
| Progresión deportiva | 1500 | Días 30/60/90: objetivo técnico o de rendimiento individual acordado. 1 cumple, 0,5 avance parcial documentado, 0 no demostrado. Mantener rendimiento según objetivo cuenta igual. |
| Función y evolución | 1500 | Días 30/60/90: meta funcional personal acordada y evaluada con rúbrica equivalente. 1 cumple, 0,5 avance parcial documentado, 0 no demostrado. Peso, fotos y aspecto no adjudican puntos por sí mismos. |
| Actividad | 1000 | Una meta de movilidad diaria adecuada; pasos o alternativa de actividad accesible. Cumplir la meta basta; exceso = cero extra. |
| Recuperación | 500 | Una acción de recuperación asignada, incluso en día de descanso; no se prescribe una duración universal de sueño. |
| Evaluaciones | 500 | 1,30,60,90: completar revisión acordada. Fotos opcionales; no son condición de crédito. |

## Personalización y equidad

El plan inicial registra modalidad, calendario, objetivos comparables con uno mismo, método de medición, criterio observable de logro completo/parcial y alternativas accesibles. Se prohíben objetivos de pérdida rápida de peso, carga máxima obligatoria, entrenar con síntomas o exceder el plan. No usar sexo, edad, apariencia, peso absoluto, carga absoluta, número de sesiones o pasos absolutos para ordenar. El entrenador puede aprobar adaptación prospectiva por lesión, descanso, equipamiento o discapacidad; preservar las oportunidades pasadas, trazabilidad y el peso total, con revisión de cambios de denominador antes de recalcular. No permitir cambios retroactivos que borren incumplimientos. Durante pausa, usar alternativa saludable si procede; si no hay objetivo seguro, resolver individualmente sin exigir esfuerzo. Las situaciones clínicas requieren profesional pertinente. No convertir una limitación en obligación competitiva.

Rúbrica deportiva: comparar series submáximas en condiciones semejantes (ejercicio, variante, unidad, técnica y RIR registrado), o meta técnica/mantenimiento preacordada. Récord informativo si supera el valor comparable anterior, sin puntos directos. Rúbrica funcional: movilidad, autonomía, tolerancia a actividad o meta de mantenimiento preacordada con prueba repetible; medidas/fotos voluntarias solo contexto privado. Acordar umbrales personalizados antes de cada período, incluir evidencia y motivo de decisión; la aplicación no decide a partir de porcentajes de pérdida o ganancias. Revisión humana necesaria para crédito parcial/completo.

## Validación y auditoría

El plan y el corte de día pertenecen al servidor, zona America/Argentina/Buenos_Aires. Evento original con identificador, edición/cohorte, participante, tipo, día, fuente, fecha de recepción, versión del plan. Dedupe por identificador y slot. Cliente declara evidencia, nunca puntos ni estado de verificación. El servidor concilia fuente, límites de calendario y revisión; discrepancias pasan a cola administrativa, no a sanción automática. Registro tardío excepcional con motivo y fecha real de recepción. Revisiones con versión esperada, historial append-only, actor y motivo; retiro de evidencia revoca el crédito. No usar sensores como certeza absoluta ni impedir modalidad manual accesible. Pasos acumulados desde dispositivo requieren reconcilación de reinicios y cambio de día, revisión de valores atípicos y fuentes superpuestas; no exponer umbrales de detección en la interfaz. Sin implementar todavía el flujo de decisión transaccional, el cálculo puro no es una frontera de seguridad.

## Elegibilidad, desempate y Awards

Finisher candidato: día 90, >=80% de las sesiones acordadas verificadas y cuatro controles completos; no exigir fotos, peso ni posición. Para adjudicación competitiva se requiere además consentimiento vigente, aprobación de inscripción y cuenta, revisión final de evidencia, resolución de discrepancias y aprobación de edición. Ranking provisional debe indicar estado. Desempate: EPS, puntos de entreno, disciplina; empate persistente comparte mérito, se resuelve presupuesto de premios previamente, nunca por orden de inscripción. No publicar UID ni datos privados.

| Reconocimiento | Regla candidata |
|---|---|
| CHAMPION | posición 1 |
| ELITE | posiciones 2–3 |
| TOP 5 | posiciones 4–5 |
| TRANSFORMATION | mejor evolución funcional relativa al objetivo personal; no valoración estética |
| DISCIPLINE | disciplina, luego cumplimiento; empate compartido |
| RESILIENCE | adaptación segura y continuidad documentada, nominación revisada con consentimiento, sin divulgar motivos médicos |
| FINISHER | criterios de finalización |

Catálogo por edición: placa, indumentaria, suplementos o alternativa equivalente, asesoría, descuento, certificado, insignia e informe. Estado inicial draft; sin cantidades, precios ni promesas. Publicación únicamente tras aprobación explícita y revisión de elegibilidad. Salón de la fama voluntario; revocable; alias o nombre autorizado. Certificado de finalización no es certificación profesional. Notificaciones discretas, horario silencioso configurable, sin mensajes de culpa ni incentivo de actividad extra.

## Simulación conceptual

Dos a cinco sesiones semanales, atleta avanzado con objetivo de mantenimiento, principiante, casa sin pesas, adulto mayor y adaptación de movilidad pueden alcanzar los mismos máximos al cumplir su plan. El motor confirma equivalencia matemática, no valida todavía la consistencia humana de rúbricas: calibrar revisores en staging con casos ficticios y medir discrepancias antes de premios.
