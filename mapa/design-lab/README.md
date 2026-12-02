# Laboratorio visual ELESFIT
Base: fix/app-continuity-dec01 (PR #13). Rama aislada. No fusionar la rama completa: seleccionar únicamente los archivos visuales tras revisar el estado técnico vigente.

Prototipo sin autenticación, datos reales, API, almacenamiento ni pagos. No publicar en producción. Abrir index.html desde un servidor local. Usa tokens existentes. Las seis vistas son ejemplos de composición, no nuevas reglas de negocio. Se referencia el mismo assets/logo-elesfit.png de mapa/index.html; no se modifica el binario. Mantener nutrición, anatomía, compras y administración existentes en la integración; no eliminar módulos.

Pendiente: pruebas visuales 320/360/390/768/1280 px, contraste, teclado, lector de pantalla, estados de carga/error/vacío, acceso suspendido y prelanzamiento, integración de fotografías aprobadas y adaptación de selectores existentes sin tocar IDs ni eventos. No modificar auth-entry.js, backend, Firestore, ranking ni service worker en esta fase.
## Segunda fase
Seis fondos WebP locales, logo existente, navegación con foco en encabezados, video gym-v.mp4 opcional en bienvenida (sin descarga hasta interacción). El video se detiene al salir. Los archivos de ambientación no constituyen demostraciones técnicas de ejercicios. Pendiente inspección visual de encuadres y selección de demostraciones masculina/femenina. No se verificó reproducción ni contraste mediante navegador.
