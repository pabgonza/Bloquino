# Proposal

## Why

Compilar es ejecutar un programa del servidor con texto que escribe otro. Hoy, en la sala, ese programa corre como root y sin límites (comprobado el 2026-12-24 contra el contenedor propio, con archivos inofensivos):

- `#include "/etc/os-release"` devuelve líneas de ese archivo en el mensaje de error, y `.incbin` mete un archivo del contenedor en el programa compilado.
- En el mismo contenedor está la clave de la autoridad certificadora (`/certs/ca.key`), en la que confían los equipos de los alumnos. Root puede leerla.
- `arduino-cli` obedece un `sketch.yaml` enviado por el alumno, y ese archivo admite pedir plataformas de otros sitios.
- No hay tiempo límite: con tres compilaciones colgadas se ocupan los tres cupos y la clase se queda sin simular.
- nginx publica todo `/api/compile/`, no solo las dos rutas que usa la página.

En una sala de niños conocidos el riesgo es bajo, pero el arreglo es corto. En internet sería inaceptable; ahí la salida es otra (`h12-compilador-navegador`).

## What Changes

- El backend corre con un usuario sin privilegios; las claves quedan legibles solo para root.
- Solo se compila para Arduino UNO y solo se aceptan archivos `.ino`, `.h`, `.cpp` y `.c` sin carpetas.
- Tiempo límite por compilación, que termina también los procesos hijos; memoria y procesos del contenedor con tope.
- nginx deja pasar solo `start` y `status`.

Fuera: rehacer la autoridad certificadora. No hay señales de que alguien haya leído la clave, y rehacerla obliga a reinstalarla en cada equipo. Cuando exista la web pública (`h14`), deja de hacer falta y conviene quitarla de los equipos.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `despliegue/imagen-sala`: «Solo la compilación sale a la red» se ajusta a las dos rutas; requisitos nuevos de límites y privilegios.

## Impact

- `Dockerfile.bloquino`, `docker/bloquino-entrypoint.sh`, `docker/bloquino-nginx.conf`, `docker-compose.bloquino.yml`.
- `backend/app/api/routes/compile.py` y `services/arduino_cli.py` (Velxio, con `Bloquino:`). La restricción a UNO se activa con una variable que pone la imagen de la sala, para que `velxio-spike` y el modo profe de desarrollo sigan compilando otras placas.
- En la sala, `?profe` deja de compilar para Nano y Mega, que hoy sí funcionan ahí.
