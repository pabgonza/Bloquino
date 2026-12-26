# Tasks

## 1. Servo

- [x] 1.1 Test que falla: en `bloquino-servo-extremos.test.ts`, dos corridas con los ciclos de vuelta a 0 entre medio y sin volver a enganchar la pieza. Verificar: hoy el ángulo sale de 0-180.
- [x] 1.2 `ComplexParts.ts`, camino AVR: si los ciclos retroceden, tratar el pulso como el primero. Verificar: pasa 1.1 y los tests que ya había.
- [x] 1.3 `PinTrace.ts`: seguir la conexión por los contactos que un botón une siempre (`1.l`-`1.r` y `2.l`-`2.r`) y distinguir 5 V de GND por el nombre del riel, porque hoy los dos dan `-1`. Verificar: test con el circuito del ejemplo 15 y con la alimentación al revés.
- [x] 1.4 Sin señal, en AVR, no leer OCR1A; sin 5 V o GND, no mover. Verificar: test por cada caso.

## 2. Buzzer y cables

- [x] 2.1 Buzzer: exigir las dos patitas y limpiar `pwmActive` y la nota al detener; al ocultar la pestaña el audio se suspende y sigue al volver. Verificar: `bloquino-buzzer-tono.test.ts` con un caso por punto.
- [x] 2.2 `DynamicComponent.tsx`: la huella de cables incluye los pines de la placa a los que llega cada patita. Verificar: test que cambia el cable de la placa con protoboard de por medio.

## 3. Avisos

- [x] 3.1 `revisionDisplay.ts`: sumar el LED RGB. Verificar: `bloquino-revision-display.test.ts` con y sin resistencias, ánodo y cátodo común.
- [x] 3.2 Aviso de simulación lenta, comparando ciclos con reloj cada 2 s. Verificar: con la CPU frenada ×6 en Chrome aparece, y sin frenar no.

## 4. Cierre

- [x] 4.1 Los 15 ejemplos y los programas de `Curso_Arduino` simulan igual con las piezas exigiendo alimentación. Verificar: recorridos `ejemplos` y `s2` a `s10`; corregir el circuito que falte.
- [x] 4.2 En la página: iniciar, detener en 90° e iniciar sin cambios, leyendo el ángulo. Verificar: queda dentro de 0-180. Pasar este caso a `scripts/recorrido/s6.js`.
- [x] 4.3 `sala.ps1 --build`, y sumar lo que haya que mirar en la mesa a `docs/bloquino-prueba-con-el-kit.md`.
