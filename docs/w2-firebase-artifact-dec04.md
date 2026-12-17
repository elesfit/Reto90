# W2 · Protección de artefactos Firebase

La candidata del PR #43 (068785f) pasó los checks de GitHub Credential boundary y Backend tests, incluidos emuladores, ejecuciones 47252226270 y 47252226276. La comprobación no confirma el estado real desplegado.

Este seguimiento depende de #43. Refuerza el build web staging y el shell local de Capacitor: comprueba archivos no rastreados, nombres sensibles, patrones de material privado y enlaces simbólicos en frontend antes de copiar. Rechaza entradas dudosas y conserva el último resultado válido. No recopila ni imprime valores. El APK usa una URL remota, por lo que el control web protege el contenido remoto cuando se construye mediante el flujo staging y el control nativo protege el shell empaquetado.

La revisión de alertas y restricciones de la clave pública continúa a cargo de W1. W0 debe consolidar con #42 las exclusiones Git antes de integrar. No se modifica el identificador público Firebase, no se oculta la credencial ni se desactiva ninguna alerta. Sin despliegue ni revocación.
