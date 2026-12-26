# Tasks

## 1. Abrir y restaurar

- [x] 1.1 Validador puro `revisarProyecto(json)`: placas, piezas (contra `components-metadata.json`), cables con sus dos extremos, archivos, y bloques cargados en un workspace de prueba. Devuelve `ok`, `dañado` o `masNuevo`. Los metadatos llegan por la red: se esperan, y si no llegan se avisa como falla de conexión, sin apartar el proyecto ni llamarlo más nuevo. Verificar: tests con los casos de la revisión, los 15 ejemplos y los del curso.
- [x] 1.2 `abrir()` lo usa antes de tocar los stores. Verificar: tras cada rechazo, el proyecto anterior sigue y un archivo sano abre.
- [x] 1.3 `restaurar()`: lo ilegible pasa a otra clave, con aviso y descarga. Verificar: test, y en la página con `localStorage` alterado.
- [x] 1.4 Límite de error de React alrededor de la página, con la pantalla de rescate. Verificar: provocar un error al dibujar y salir de él.

## 2. Guardar

- [x] 2.1 Revisión dentro de lo guardado y evento `storage`: la pestaña atrasada avisa y no escribe. Verificar: guion con dos pestañas.
- [x] 2.2 El autoguardado no se posterga por la salida serie ni serializa el proyecto en cada carácter. Verificar: test con temporizador simulado y serie continua.

## 3. Compilar y simular

- [x] 3.1 `crearPlaca` no copia `compiledProgram`. Verificar: test de copiar, pegar e iniciar, y de borrar y Ctrl+Z.
- [x] 3.2 Un solo estado «ocupado» para compilar, simular y cargar; se marca compilado lo que se envió, no lo que hay al terminar. Verificar: tests de clics repetidos y de editar durante la compilación.
- [x] 3.3 Motivo `sinServidor` en simular y cargar, con su texto. Verificar: con el backend apagado.
- [x] 3.4 Ctrl+Z no cambia el circuito con la simulación corriendo, como las demás teclas. Verificar: recorrido.

## 4. Cierre

- [x] 4.1 `npx vitest run`, tipos de `bloquino/`, recorridos `grupo`, `placas` y `ejemplos`.
- [x] 4.2 `sala.ps1 --build`.
