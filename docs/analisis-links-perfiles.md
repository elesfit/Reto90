# Análisis de la página de links (elesfit.com.ar/links) con perfiles simulados

Fecha: 6/12/2026. Revisado sobre `main` de elesfit.github.io (`02fd0bb`), a 390 px (teléfono) en tema oscuro y claro.

> Los perfiles son **simulados**: sirven para ordenar hipótesis, no reemplazan datos reales. La página
> no tiene ninguna medición de clics, así que hoy no se puede saber qué botón convierte.

## Qué hay hoy (de arriba hacia abajo)

1. Cinta con «Reto ELESFIT 90 · Primer grupo: 1 de febrero · Asesorías online · Casa o gimnasio · Cupos limitados».
2. Foto de portada, avatar con insignia de verificación, nombre, «Entrenador personal · Instructor de musculación».
3. Frase: «Entrenamiento con seguimiento real: medimos, ajustamos y progresás.» y etiquetas «+5 años · Plan a medida · Online y presencial».
4. Tarjeta grande del **Reto 90** (lista de espera · precio fundador $30.000 · cuenta regresiva al 1/2) → `/Reto90/`.
5. **Asesorías online** («Base, Pro y Élite», sin precio) → home `/`.
6. **Resultados reales** con 3 antes y después → `/#resultados`.
7. **¿Qué plan me conviene?** (test de 30 s) → `/#test`.
8. **WhatsApp** con mensaje «Hola Leandro, te escribo desde Instagram».
9. **Recetario** ($8.500) → `/recetario/`.
10. «¿Ya sos alumno?»: App PLANNI y Mi mapa.

Medido: 22 pedidos, **6 MB** en total; 5,6 MB son la portada del recetario (un PNG de 989×1400 traído
de un servidor externo y mostrado a 56 px). El resto de la página pesa unos 450 KB.

## Perfiles

### 1. Caro, 34, nunca entrenó en serio, llega desde un reel en el navegador de Instagram

- Lo primero que ve es la tarjeta del Reto: le llama la atención, pero «lista de espera» no le dice **qué tiene que hacer hoy**. Entra a la landing larga y se va.
- Le da vergüenza preguntar por WhatsApp sin saber qué plan pedir; el test le vendría bien, pero está 4.º y abajo del pliegue.
- Con datos móviles, la página tarda por la imagen de 5,6 MB (aunque la parte de arriba carga primero).
- **Qué la haría convertir:** un botón claro «Anotarme en la lista de espera» que abra WhatsApp con el mensaje armado, y el test más arriba con la promesa «te digo qué plan te sirve».

### 2. Martín, 28, va al gimnasio hace 2 años y está estancado

- Busca asesoría, no el reto. «Asesorías online · Base, Pro y Élite» no dice precio ni qué cambia entre planes: tiene que ir a la home y buscar.
- Los antes y después lo convencen más que cualquier texto, pero las fotos son chicas (171×256) y no dicen en cuánto tiempo.
- **Qué lo haría convertir:** «Asesorías desde $X/mes» en la tarjeta, y que el link lleve directo a los planes (no al inicio de la home).

### 3. Lorena, 42, mamá, entrena en casa y mira el precio

- «Casa o gimnasio» y «$30.000» le sirven. La cuenta regresiva al 1 de febrero (56 días) le dice que «falta mucho» y lo deja para después.
- No sabe que la preventa arranca el 5/1 ni que el precio fundador se pierde después.
- **Qué la haría convertir:** que la cuenta regresiva cuente hasta **la apertura de la preventa** (5/1) mientras dura la lista de espera, con «Precio fundador solo en preventa».

### 4. Gustavo, 51, escéptico, vio muchos «coaches» en Instagram

- La insignia de verificación al lado de la foto le parece copiada de Instagram y le baja confianza: no es una verificación de nadie.
- Valora «+5 años», «Instructor de musculación» y las fotos reales; le falta saber **qué título o formación** tenés.
- **Qué lo haría convertir:** sacar la insignia, sumar la formación (si existe y se puede nombrar) y una frase corta de un alumno real con nombre (con permiso).

### 5. Sofi, alumna actual

- Encuentra rápido «App PLANNI» y «Mi mapa», aunque están al final. Bien.
- **Mejora menor:** nada urgente; podría quedar como está.

### 6. Alguien que entra el 5/1, día que abre la preventa

- Hoy la tarjeta cambia sola de texto («Preventa exclusiva · $30.000»), bien. Pero el botón sigue llevando a la landing larga, no al pago o al WhatsApp de inscripción.
- **Qué lo haría convertir:** en preventa, que la tarjeta tenga un botón directo de inscripción (el mismo destino que usa la landing, sin cambiarlo).

## Problemas encontrados, por impacto

| # | Problema | Por qué importa | Arreglo propuesto |
|---|----------|-----------------|-------------------|
| 1 | Portada del recetario de **5,6 MB** externa | Gasta datos y hace lenta la página en el navegador de Instagram; si ese servidor cae, se rompe | Versión local webp de ~10 KB |
| 2 | Sin medición de clics | No se puede saber qué funciona | Agregar `?utm_source=instagram&utm_medium=links` a los destinos propios o un contador simple (requiere elegir herramienta: decisión de Leandro) |
| 3 | La tarjeta del Reto no dice qué hacer hoy | «Lista de espera» sin acción clara | Botón «Anotarme» que abre WhatsApp con mensaje armado («Quiero anotarme en la lista de espera del Reto 90») |
| 4 | Cuenta regresiva al 1/2 durante la lista de espera | 56 días se lee como «hay tiempo» | Contar hasta la preventa (5/1) y decir «Precio fundador solo en preventa» |
| 5 | WhatsApp con un único mensaje genérico | Leandro no sabe qué le interesa a quien escribe y la persona no sabe qué decir | Mensaje según la tarjeta: reto, asesoría o recetario |
| 6 | Asesorías sin precio y link a la home | Un paso más para quien ya quiere comprar | «Desde $X/mes» (con el precio vigente de la home) y link directo a los planes |
| 7 | Insignia de verificación propia | Puede leerse como falsa | Sacarla |
| 8 | Test en 4.º lugar | Es la mejor puerta para el indeciso | Subirlo al 2.º o 3.º lugar |
| 9 | Cinta con 5 mensajes en movimiento | Se lee poco y compite con la tarjeta del Reto | Dejar 2 mensajes o quitarla |

## Lo que ya funciona

- Una sola acción destacada (el Reto) con foto real de Leandro y precio visible.
- Resultados con fotos reales en la propia página.
- Textos cortos, tema claro y oscuro, carga inicial rápida (LCP ~0,4 s en local).
- Acceso de alumnos separado y al final.

## Orden sugerido

1. Arreglos sin decisión pendiente: 1 (imagen), 4 (cuenta regresiva), 5 (mensajes de WhatsApp), 7 (insignia), 8 (orden).
2. Con un dato de Leandro: 6 (precio «desde» de asesorías) y la formación para el perfil 4.
3. Con una decisión de Leandro: 2 (medición) y 3/6 del perfil 6 (botón directo de inscripción, usando el mismo destino que ya usa la landing).
