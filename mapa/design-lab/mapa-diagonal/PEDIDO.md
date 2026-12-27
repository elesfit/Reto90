# Pedido para Codex: mapa del reto visto en diagonal

## Qué es
La app Reto ELESFIT 90 va a reemplazar sus dos mapas por **uno solo**: un camino vertical de 13 semanas, estilo Duolingo, con el personaje parado en la semana actual y un jefe al final de cada fase. Tu parte son **solo los dibujos**. El camino, los textos y el código los hace Claude.

- Repositorio: `elesfit/Reto90`. Rama nueva: `codex/mapa-diagonal`, desde `claude/w1-pulido`.
- Entregá todo en `mapa/design-lab/mapa-diagonal/`. No toques ningún otro archivo, no abras PR y no publiques nada.

## La cámara (lo más importante)
- Vista **desde arriba en diagonal**, inclinada unos 45°, como un juego de rol visto de arriba. **No** cenital pura: se tienen que reconocer cara, pelo y ropa.
- La misma inclinación, la misma luz (desde arriba a la izquierda) y la misma escala en **todos** los archivos.
- El camino **baja** por la pantalla: el personaje camina hacia quien mira, así se le ve la cara.
- Sin sombra larga. Solo una sombra ovalada corta bajo los pies, incluida en el dibujo.

## Referencias
Son los mismos personajes de siempre, desde otro ángulo. Mirá estas tiras en `mapa/prototipos/mapa-sprites/`:

| Quién | Archivo | Rasgos que no pueden cambiar |
|---|---|---|
| Hombre | `hombre-idle.webp` | Pelo castaño oscuro corto, remera y short negros con vivos rojos, zapatillas negras de suela roja |
| Mujer | `mujer-idle.webp` | Cola de caballo castaña, misma ropa |
| Jefe fase 1 | `jefe-fase1-quieto.webp` | Sillón rojo con cara de sueño, manta negra y roja |
| Jefe fase 2 | `jefe-fase2-quieto.webp` | Espectro de tela roja con relojes y carteles colgando |
| Jefe fase 3 | `jefe-fase3-quieto.webp` | Gigante de piedra gris encadenado, grietas y ojos rojos |
| Jefe final | `jefe-final-quieto.webp` | El propio atleta, oscuro, con aura roja |

Mismo estilo: contorno oscuro, sombreado suave, cabeza grande.

## Colores
Negro, grises, blanco, rojo `#E6454D`, rojo oscuro `#A13036`, bordó `#4D0F16`, hueso `#F3E9DD`, rosa `#FF9C9C`. Piel y pelo, naturales.
**Nada de** verde, azul, naranja, amarillo ni dorado. Los relojes y carteles del jefe 2, que hoy son dorados, van en hueso y gris.

## Qué entregar

### 1. Personajes
Para `hombre` y `mujer`, tiras horizontales de cuadros de **256 × 256**:

| Archivo | Cuadros | Qué hace |
|---|---|---|
| `{quien}-quieto.webp` | 8 | Respira, de frente. Se repite sin salto |
| `{quien}-camina.webp` | 8 | Camina hacia abajo y a la derecha. Se repite sin salto. Para la izquierda lo espejamos, así que nada de texto en la ropa |
| `{quien}-golpea.webp` | 8 | Golpe o empuje hacia el jefe, y vuelve |
| `{quien}-festeja.webp` | 12 | Brazos arriba, y vuelve a la pose de quieto |

### 2. Jefes
Para `jefe1`, `jefe2`, `jefe3` y `jefe-final`, cuadros de **320 × 320**:

| Archivo | Cuadros | Qué hace |
|---|---|---|
| `{jefe}-quieto.webp` | 8 | Se repite sin salto |
| `{jefe}-golpe.webp` | 8 | Recibe un golpe y se recompone |
| `{jefe}-derrotado.webp` | 8 | Cae. El último cuadro queda fijo |
| `{jefe}-retrato.webp` | 1 | **512 × 512, de frente, no en diagonal.** Cara y hombros llenando el cuadro. Se ve a 72 px en una esquina: tiene que reconocerse a ese tamaño |

Derrotado no es violento: sin sangre ni heridas. El sillón se desinfla, el espectro se deshace, el gigante suelta las cadenas, el atleta oscuro pierde el aura.

### 3. Suelo de cada fase
`suelo-fase1.webp`, `suelo-fase2.webp`, `suelo-fase3.webp` y `suelo-final.webp`, de **1080 × 1920**, sin transparencia.
- El borde de arriba y el de abajo tienen que coincidir: la imagen se repite en vertical.
- Oscuro y tranquilo. Los detalles van en los costados; el **60 % central queda casi liso**, porque ahí pasan el camino y los textos.
- Fase 1, barrio de noche. Fase 2, galpón y gimnasio industrial. Fase 3, montaña al atardecer rojo. Final, estadio con reflectores.
- No dibujes el camino: lo hace el código.

### 4. Paradas del camino
Un cuadro cada una, **256 × 256**, misma diagonal, transparentes:
- `semana-pendiente.webp`: plataforma redonda de piedra apagada.
- `semana-actual.webp`: la misma, encendida en rojo.
- `semana-superada.webp`: la misma, en rojo pleno con un tilde blanco.
- `semana-incompleta.webp`: la misma, gris con el borde partido. Sin cruz ni gesto de reto.
- `plataforma-jefe.webp`, de 384 × 384: más grande, para el cierre de fase.

Las cuatro paradas de semana tienen el mismo tamaño y la misma posición; solo cambia el estado.

## Reglas técnicas
- WebP. Con transparencia real en personajes, jefes y paradas: sin fondo ni halo claro en los bordes.
- **Los pies apoyan en la misma línea en todos los cuadros**: a 232 px del borde de arriba en los personajes y a 290 px en los jefes. El cuerpo centrado, sin temblar de un cuadro a otro.
- La cabeza mide lo mismo en todos los cuadros y en todas las animaciones de un personaje.
- Margen libre de 8 px como mínimo en cada cuadro.
- Peso máximo: personajes 120 KB por tira, jefes 160 KB, retratos 40 KB, suelos 150 KB, paradas 15 KB.
- Sin textos, números, logos ni marcas dentro de los dibujos.
- Nada tomado de otros juegos ni aplicaciones.

## Orden de trabajo
1. **Primero, una prueba**: `lamina-prueba.png` con hombre, mujer y los cuatro jefes en un cuadro quieto, a la misma escala y sobre `suelo-fase1`. Pará ahí y esperá el visto bueno de Leandro.
2. Con el OK, las animaciones, los retratos, los suelos y las paradas.
3. Al final, `lamina.png` con todo junto, y una fila de los personajes a 96 px y los retratos a 72 px, que es como se ven en el celular.
4. `medidas.json` con cuadros, tamaño y línea de apoyo de cada tira.

En `NOTAS.md` contá qué herramienta usaste y qué quedó sin resolver. Si algo no llega a la calidad de las tiras actuales, decilo en vez de entregarlo como terminado.
