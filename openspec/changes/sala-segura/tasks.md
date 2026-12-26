# Tasks

## 1. Pedidos

- [x] 1.1 `compile.py`: con `BLOQUINO_SOLO_UNO`, aceptar solo `arduino:avr:uno` y nombres `^[A-Za-z0-9_-]+\.(ino|h|cpp|c)$`. La página ya quita `bloques.json` antes de enviar (`deviceFiles`); comprobar que un `.vlx` con carpetas dé un mensaje claro. Verificar: tests que rechazan `sketch.yaml`, `a/b.h` y otra placa, y aceptan los 15 ejemplos.
- [x] 1.2 Tiempo límite que mata el grupo de procesos completo. Verificar: test con un programa que se incluye a sí mismo dos veces; no queda ningún `cc1plus` vivo.

## 2. Contenedor

- [x] 2.1 Hoy el core, los índices y las librerías están bajo `/root`, donde otro usuario no entra: moverlos a `/opt/arduino` (de root, solo lectura) con `ARDUINO_DIRECTORIES_DATA` y `ARDUINO_DIRECTORIES_USER`.
- [x] 2.2 Usuario propio para uvicorn, con su caché y sus temporales; el precalentado de la imagen se hace como ese usuario. nginx sigue leyendo las claves como root. Verificar: `docker exec` muestra el uid, el primer programa no espera al core, y los 15 ejemplos compilan.
- [x] 2.3 Compose: `mem_limit`, `pids_limit`, `no-new-privileges`. Medir la memoria con 15 compilaciones a la vez antes de fijar el tope. Verificar: `scripts/prueba-carga.mjs` sigue bajo 15 s.
- [x] 2.4 nginx: solo `start` y `status/`; `application/wasm` comprimido y con caché, porque cada alumno baja 25,6 MB de ngspice al entrar. Verificar: `boards`, `setup-status` y `ensure-core` dan 404; la primera visita baja menos de 15 MB.

## 3. Cierre

- [x] 3.1 Repetir contra la sala las comprobaciones de la propuesta: leer un archivo público del contenedor es aceptable; leer la clave, no. Nunca probar imprimiendo la clave: usar un archivo de prueba con los mismos permisos.
- [x] 3.2 `sala.ps1 --build`, recorrido `sala.js` y la carga a la placa por `https://`.
- [x] 3.3 `docs/bloquino-dia-de-clase.md`: si cambia algo que el profesor ve.
