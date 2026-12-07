# Atlas muscular 3D · créditos y licencias

## Modelo 3D (`ELESFIT_Atlas_Muscular_3D.glb`)

- **Fuente:** [Free Muscles](https://github.com/tiralonghipol/free-muscles), de tiralonghipol. Archivo original: `public/anatomy.glb`.
- **Origen anatómico:** [Z-Anatomy](https://www.z-anatomy.com/), de Lluís Vinent, basado en [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/) (© The Database Center for Life Science, DBCLS).
- **Licencia:** [Creative Commons Atribución-CompartirIgual 4.0 Internacional (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/deed.es). El texto completo está en `CC-BY-SA-4.0.txt`.
- **Cambios de ELESFIT:** se editaron materiales y etiquetas, y se agruparon 325 mallas en 17 grupos con nombres en español (`grupos-musculares.json`). La geometría no se modificó. Este archivo y sus adaptaciones se distribuyen bajo la misma licencia CC BY-SA 4.0.
- **Avisos originales del proyecto:** `LICENSE-upstream.txt`.
- **Uso:** referencia educativa general. La activación muscular cambia según el ejercicio, la técnica y la anatomía de cada persona.

## Software

- **three.js r169** (`vendor/`): licencia MIT, en `vendor/LICENSE`. Los imports `from 'three'` se cambiaron por `./three.module.js` para servir los archivos desde esta carpeta sin importmap. `GLTFLoader` ya venía ajustado en el paquete del Atlas para resolver `BufferGeometryUtils` localmente.
- **Decodificador Draco** (`draco/`): © Google, licencia Apache 2.0, en `draco/LICENSE`. Distribuido con three.js.

## Músculos de los ejercicios

Para los ejercicios de la rutina, los músculos se toman de `mapa/data/exercise-catalog.json` (ver `mapa/data/exercise-catalog-LICENSE.txt`) mediante el mapa de equivalencias de `muscle-map.js`. No se completan músculos que el catálogo no trae.
