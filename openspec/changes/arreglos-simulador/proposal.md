# Proposal

## Why

En una clase el servo quedó girando sin fin. La causa está en el parche del giro gradual (2026-11-15): recuerda el ciclo del último pulso, y al detener e iniciar sin cambiar el programa la placa vuelve a 0 y el tiempo transcurrido sale negativo. Reproducido el 2026-12-24: tras 14 s de simulación, el brazo saltó a 2244° (`docs/revision-2026-12-24.md`).

La misma revisión encontró casos donde la pantalla permite lo que en la mesa no funciona o daña una pieza.

## What Changes

- **Servo**: detener e iniciar no lo hace girar de más; sin cable de señal, 5 V o GND no se mueve.
- **Buzzer**: suena solo con las dos patitas conectadas, y una corrida nueva no hereda el estado de la anterior.
- **Protoboard**: cambiar un cable a través de la protoboard se nota de inmediato, sin recompilar.
- **LED RGB sin resistencias**: aviso en «Revisa tu circuito», como el de los displays.
- **Computador lento**: si la simulación va más lenta que el reloj, la página lo dice.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `simulacion/kit`: requisitos nuevos de los cinco puntos.

## Impact

- Archivos de Velxio, con el comentario `Bloquino:`: `simulation/parts/ComplexParts.ts`, `components/DynamicComponent.tsx`.
- Propios: `bloquino/revisionDisplay.ts`, `bloquino/PaginaAlumno.tsx`, `bloquino.json`.
- Un circuito guardado con el servo o el buzzer mal alimentados deja de «funcionar» en pantalla: es lo que pasa en la mesa. Revisar los 15 ejemplos y los del curso.
